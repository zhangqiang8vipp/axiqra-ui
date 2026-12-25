import { useDeferredValue, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Tree } from "react-arborist";
import { useVirtualizer } from "@tanstack/react-virtual";
import { motion } from "motion/react";
import { Markdown } from "@/components/Markdown";
import { DocTocRail } from "@/components/DocTocRail";
import { RichEditor } from "@/components/RichEditor";
import {
  AlertTriangle,
  Bot,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Folder,
  GitCompareArrows,
  Globe,
  History,
  Link2,
  MessageSquareQuote,
  Search,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Workflow,
} from "lucide-react";
import { KB_DOCS, KB_TREE_DATA, TOTAL_DOCS, getDocIndexAt, type KbTreeNode } from "@/data/mockData";
import { AgentIcon, MemberWithAgentsAvatar } from "@/components/AgentAvatar";
import { AgentSilkRibbon, MODEL_RIBBONS } from "@/components/canvas/agentBrandTheme";
import { useTheme } from "@/lib/theme";
import { cn, copyToClipboard, formatCount } from "@/lib/utils";

export function KbPage() {
  const { toast } = useTheme();
  const [activeDocId, setActiveDocId] = useState("doc-v24");
  const [sidebarMode, setSidebarMode] = useState<"tree" | "index">("tree");
  const [viewMode, setViewMode] = useState<"read" | "edit">("read");
  const [subTab, setSubTab] = useState<"doc" | "versions" | "proposals" | "share" | "ingest">("doc");
  const [docDrafts, setDocDrafts] = useState<Record<string, string>>({});
  const [qaOpen, setQaOpen] = useState(false);
  const [qaInput, setQaInput] = useState("");
  const [qaMessages, setQaMessages] = useState([
    { role: "ai", text: "你好！我可以基于当前团队 10,200 篇文档直接回答问题，并附上出处引用。试试问我：「临时外链最长能开多久？」" },
  ]);
  const [ttlHours, setTtlHours] = useState(72);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const docScrollRef = useRef<HTMLDivElement>(null);

  const doc = KB_DOCS[activeDocId] ?? KB_DOCS["doc-v24"];
  const body = docDrafts[doc.id] ?? doc.markdown;
  const docRibbon = MODEL_RIBBONS[doc.ownerModels[0] ?? "gemini"];

  // 零分配快速路径：无检索词时直接按索引 virtualize，输入时使用 deferredSearch 不卡主线程
  const filteredDocIndices = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return null;
    const list: number[] = [];
    for (let i = 0; i < TOTAL_DOCS; i++) {
      const d = getDocIndexAt(i);
      if (d.title.toLowerCase().includes(q) || d.space.toLowerCase().includes(q)) list.push(i);
    }
    return list;
  }, [deferredSearch]);

  const docCount = filteredDocIndices ? filteredDocIndices.length : TOTAL_DOCS;

  const idxRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: docCount,
    getScrollElement: () => idxRef.current,
    estimateSize: () => 52,
    overscan: 6,
  });

  const handleQa = () => {
    const q = qaInput.trim();
    if (!q) return;
    setQaMessages((prev) => [
      ...prev,
      { role: "user", text: q },
      {
        role: "ai",
        text: "根据《发版手册 v24》与《临时分享规范》，免登录临时外链默认 **72 小时** 有效，最长可设 **720 小时（30 天）**，且可随时点击「停用」立即收回权限。（注：旧规范文档已有 68 天未核验，建议复核更新。）",
      },
    ]);
    setQaInput("");
  };

  return (
    <div className="flex h-full w-full min-h-0 overflow-hidden bg-[var(--bg-canvas)]">
      {/* 左列：空间目录 / 万级索引 + 知识健康度卡片 */}
      <aside className="flex w-[272px] shrink-0 flex-col border-r bg-[var(--bg-surface)]">
        <div className="space-y-2.5 border-b p-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-[15px] font-bold">知识库</h1>
              <p className="text-[11px] text-[var(--ink-muted)] tabular-nums">共 {formatCount(TOTAL_DOCS)} 篇文档</p>
            </div>
            <button
              onClick={() => setQaOpen((v) => !v)}
              className={cn(
                "flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors",
                qaOpen ? "bg-[var(--accent)] text-white" : "bg-[var(--accent-soft)] text-[var(--accent-ink)]",
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              智能问答
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-full bg-[var(--bg-subtle)] p-0.5 text-[11.5px]">
            <button
              onClick={() => setSidebarMode("tree")}
              className={cn("rounded-full py-1 font-medium transition-colors", sidebarMode === "tree" ? "bg-[var(--bg-surface)] shadow-xs" : "text-[var(--ink-muted)]")}
            >
              空间目录
            </button>
            <button
              onClick={() => setSidebarMode("index")}
              className={cn("rounded-full py-1 font-medium transition-colors", sidebarMode === "index" ? "bg-[var(--bg-surface)] shadow-xs" : "text-[var(--ink-muted)]")}
            >
              全库索引
            </button>
          </div>
        </div>

        {sidebarMode === "tree" ? (
          <div className="flex flex-1 min-h-0 flex-col justify-between">
            <div className="min-h-0 flex-1 overflow-hidden p-2">
              <Tree<KbTreeNode>
                initialData={KB_TREE_DATA}
                openByDefault
                width={254}
                height={380}
                indent={14}
                rowHeight={34}
                onSelect={(nodes) => {
                  const n = nodes[0];
                  if (n?.data.docId) {
                    setActiveDocId(n.data.docId);
                    setSubTab("doc");
                  }
                }}
              >
                {({ node, style }) => (
                  <div
                    style={style}
                    onClick={() => {
                      if (node.isInternal) node.toggle();
                      else if (node.data.docId) {
                        setActiveDocId(node.data.docId);
                        setSubTab("doc");
                      }
                    }}
                    className={cn(
                      "flex cursor-pointer items-center gap-1.5 rounded-lg px-2 text-[12.5px] transition-colors",
                      node.data.docId === activeDocId
                        ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent-ink)]"
                        : "hover:bg-[var(--bg-subtle)]",
                    )}
                  >
                    {node.isInternal ? (
                      <>
                        <ChevronRight className={cn("h-3.5 w-3.5 shrink-0 transition-transform", node.isOpen && "rotate-90")} />
                        <Folder className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                      </>
                    ) : (
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                    )}
                    <span className="truncate">{node.data.name}</span>
                  </div>
                )}
              </Tree>
            </div>

            {/* 底部知识健康度卡片（消灭左侧下方大留白） */}
            <div className="space-y-2.5 border-t p-3">
              <div className="rounded-[14px] border bg-[var(--bg-elevated)] p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[var(--ink-2)]">知识健康度</span>
                  <span className="font-mono font-semibold text-[var(--signal-ink)] tabular-nums">94%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div className="h-full w-[94%] rounded-full bg-[var(--signal)]" />
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-[var(--ink-muted)]">
                  <span>近 30 天核验 9,588</span>
                  <span className="text-[var(--warn)] font-medium">3 篇待复核</span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="px-1 text-[10.5px] font-semibold text-[var(--ink-muted)]">最近沉淀</div>
                {[
                  { id: "doc-v24", label: "发版手册 v24", meta: "10 分钟前" },
                  { id: "doc-share", label: "临时分享规范", meta: "待复核", warn: true },
                ].map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setActiveDocId(q.id);
                      setSubTab("doc");
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11.5px] hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="truncate font-medium">{q.label}</span>
                    <span className={cn("shrink-0 text-[10px]", q.warn ? "text-[var(--warn)]" : "text-[var(--ink-muted)]")}>
                      {q.meta}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 min-h-0 flex-col">
            <div className="border-b p-2.5">
              <div className="flex items-center gap-2 rounded-full border bg-[var(--bg-subtle)]/70 px-3 py-1.5">
                <Search className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="筛选 10,200 篇文档…"
                  className="w-full bg-transparent text-[12px] outline-none"
                />
              </div>
            </div>
            <div ref={idxRef} className="flex-1 overflow-y-auto p-1.5">
              <div style={{ height: `${virtualizer.getTotalSize()}px`, position: "relative" }}>
                {virtualizer.getVirtualItems().map((vRow) => {
                  const realIdx = filteredDocIndices ? filteredDocIndices[vRow.index] : vRow.index;
                  const item = getDocIndexAt(realIdx);
                  return (
                    <div
                      key={vRow.key}
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: "100%",
                        transform: `translateY(${vRow.start}px)`,
                        contain: "layout style paint",
                      }}
                    >
                      <button
                        onClick={() => {
                          setActiveDocId(item.id);
                          setSubTab("doc");
                        }}
                        className="flex h-[48px] w-full flex-col justify-center rounded-lg px-2.5 text-left transition-colors hover:bg-[var(--bg-subtle)]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[12.5px] font-medium">{item.title}</span>
                          <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)]">{item.version}</span>
                        </div>
                        <div className="flex items-center gap-2 text-[10.5px] text-[var(--ink-muted)]">
                          <span className="truncate">{item.space}</span>
                          {item.stale && <span className="text-[var(--warn)]">待复核</span>}
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* 中列：Editorial 文档阅读画布 + 丝带封面 + Full-width Bento 子标签 */}
      <section className="flex flex-1 min-w-0 flex-col bg-[var(--bg-canvas)]">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b bg-[var(--bg-surface)]/92 px-5 py-2.5 backdrop-blur-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <MemberWithAgentsAvatar
              initials={doc.ownerInitial}
              hue={doc.ownerHue}
              modelBrand={doc.ownerModels[0]}
              size={30}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-[14px] font-bold">{doc.title}</span>
                <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.2 font-mono text-[10.5px] text-[var(--ink-2)]">{doc.version}</span>
                {doc.stale && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--warn-soft)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--warn)]">
                    <AlertTriangle className="h-3 w-3" />
                    待核验
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[var(--ink-muted)]">{doc.space} · {doc.verifiedAgo}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              to="/preview/demo-token"
              className="flex items-center gap-1 rounded-full border bg-[var(--signal-soft)] px-3 py-1.5 text-[12px] font-medium text-[var(--signal-ink)] hover:opacity-90"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              外链预览
            </Link>
            <button
              onClick={() => setViewMode((v) => (v === "read" ? "edit" : "read"))}
              className="flex items-center gap-1 rounded-full border bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] font-medium hover:bg-[var(--bg-subtle)]"
            >
              {viewMode === "read" ? <Edit3 className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {viewMode === "read" ? "编辑正文" : "阅读预览"}
            </button>
          </div>
        </div>

        {/* Spring 文档子标签 */}
        <div className="flex shrink-0 gap-1 overflow-x-auto border-b bg-[var(--bg-surface)] px-5 py-1.5 text-[12px]">
          {[
            { id: "doc" as const, label: "正文内容", icon: FileText },
            { id: "versions" as const, label: "历史版本", icon: History },
            { id: "proposals" as const, label: "AI 修订建议 (2)", icon: GitCompareArrows },
            { id: "share" as const, label: "临时外链分享", icon: Link2 },
            { id: "ingest" as const, label: "导入与迁移", icon: UploadCloud },
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id)}
                className={cn(
                  "relative flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 font-medium transition-colors",
                  active ? "text-[var(--accent-ink)]" : "text-[var(--ink-2)] hover:text-[var(--ink)]",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="kb-subtab-pill"
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                    className="absolute inset-0 rounded-full bg-[var(--accent-soft)]"
                  />
                )}
                <Icon className="relative z-[1] h-3.5 w-3.5" />
                <span className="relative z-[1]">{t.label}</span>
              </button>
            );
          })}
        </div>

        <div ref={docScrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6">
          {subTab === "doc" && (
            <div className="mx-auto max-w-[1080px] overflow-hidden rounded-[20px] border bg-[var(--bg-surface)] shadow-xs">
              {/* 顶部轻盈丝带封面条 */}
              <div className="relative border-b px-6 py-4 sm:px-9">
                <AgentSilkRibbon idSuffix={`kb-${doc.id}`} ribbon={docRibbon} subtle />
                <div className="relative z-[1] flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[var(--ink-2)]">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[var(--bg-elevated)]/90 px-2.5 py-0.5 font-medium border">
                      {doc.space}
                    </span>
                    <span className="font-mono font-semibold text-[var(--ink)]">{doc.version}</span>
                    <span className="text-[var(--ink-muted)]">· {doc.updatedAt}更新</span>
                  </div>
                  <div className="flex items-center -space-x-1">
                    {doc.ownerModels.map((b) => (
                      <span key={b} className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--bg-surface)] bg-[var(--bg-elevated)]">
                        <AgentIcon brand={b} size={11} />
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-9">
                {viewMode === "read" ? (
                  <>
                    <Markdown serif>{body}</Markdown>
                    <div className="mt-8 flex items-start gap-2.5 rounded-[14px] border bg-[var(--bg-subtle)]/60 p-3.5 text-[12px]">
                      <MessageSquareQuote className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <div>
                        <span className="font-semibold">划词批注示例 · 沈语桐：</span>
                        <span className="text-[var(--ink-2)]">「外链默认 72 小时很稳妥，建议页面右上角直接加一键复制按钮。」</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <RichEditor
                    initialMarkdown={body}
                    onSave={(text) => {
                      setDocDrafts((prev) => ({ ...prev, [doc.id]: text }));
                      setViewMode("read");
                      toast("已保存草稿");
                    }}
                  />
                )}
              </div>
            </div>
          )}

          {subTab === "versions" && (
            <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
              <div className="space-y-2.5">
                {[
                  { v: "v24", who: "林知遥 · Claude 自动沉淀", time: "10 分钟前", note: "补充 72 小时临时外链核验结果与检查清单", diff: "+18 -2", current: true },
                  { v: "v23", who: "陈明轩", time: "昨天 18:40", note: "调整 Obsidian 导入双向链接说明", diff: "+42 -9" },
                  { v: "v22", who: "周致远", time: "3 天前", note: "增加加密文档限时解锁注意事项", diff: "+26 -4" },
                ].map((ver) => (
                  <div key={ver.v} className="relative flex flex-wrap items-center justify-between gap-3 rounded-[16px] border bg-[var(--bg-surface)] p-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[12px] font-bold text-[var(--accent-ink)]">
                          {ver.v}
                        </span>
                        <span className="text-[12.5px] font-semibold">{ver.who}</span>
                        <span className="text-[11px] text-[var(--ink-muted)]">{ver.time}</span>
                        <span className="font-mono text-[10.5px] text-[var(--signal-ink)]">{ver.diff}</span>
                        {ver.current && (
                          <span className="rounded-full bg-[var(--signal-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--signal-ink)]">
                            当前版本
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] text-[var(--ink-2)]">{ver.note}</p>
                    </div>
                    {!ver.current && (
                      <button
                        onClick={() => toast(`已模拟回滚至 ${ver.v}`)}
                        className="rounded-full border bg-[var(--bg-elevated)] px-3 py-1 text-[12px] font-medium hover:bg-[var(--bg-subtle)]"
                      >
                        回滚到此版本
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="rounded-[18px] border bg-[var(--bg-surface)] p-5 space-y-3 h-fit">
                <div className="text-[13.5px] font-bold">v23 → v24 关键差异</div>
                <div className="space-y-1.5 rounded-[12px] border bg-[var(--bg-code)] p-3 font-mono text-[11.5px]">
                  <div className="text-[var(--diff-del-ink)]">- 最长有效期：7 天</div>
                  <div className="text-[var(--diff-add-ink)]">+ 默认 72 小时，最长 720 小时（30 天）</div>
                  <div className="text-[var(--diff-add-ink)]">+ 新增吊销后返回 404 边界核验项</div>
                </div>
              </div>
            </div>
          )}

          {subTab === "proposals" && (
            <div className="grid gap-3.5 lg:grid-cols-2">
              {[
                {
                  brand: "gemini" as const,
                  title: "修正《临时分享规范》中过期的「最长 7 天」表述",
                  detail: "系统当前真实上限为 720 小时（30 天），建议同步替换避免误导。",
                  diff: "最长 7 天 → 最长 720 小时（30 天）",
                },
                {
                  brand: "curator" as const,
                  title: "把本轮协作室 4 项冒烟结果补充到发版清单",
                  detail: "含免登录只读访问、内部批注隔离与立即吊销测试。",
                  diff: "新增 4 行检查表记录",
                },
              ].map((p, idx) => (
                <div key={idx} className="relative overflow-hidden rounded-[18px] border bg-[var(--bg-surface)] p-5 space-y-3">
                  <AgentSilkRibbon idSuffix={`prop-${idx}`} ribbon={MODEL_RIBBONS[p.brand === "curator" ? "openai" : p.brand]} subtle />
                  <div className="relative z-[1] space-y-2.5">
                    <div className="flex items-center gap-2">
                      <AgentIcon brand={p.brand} size={18} />
                      <span className="text-[13.5px] font-bold">{p.title}</span>
                    </div>
                    <p className="text-[12.5px] text-[var(--ink-2)]">{p.detail}</p>
                    <div className="rounded-[10px] border bg-[var(--bg-code)] px-3 py-2 font-mono text-[11px] text-[var(--ink-2)]">
                      {p.diff}
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => toast("已采纳该建议并生成新版本草稿")}
                        className="flex items-center gap-1 rounded-full bg-[var(--signal)] px-3.5 py-1.5 text-[12px] font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" />
                        采纳写入
                      </button>
                      <button
                        onClick={() => toast("已忽略此建议")}
                        className="rounded-full border bg-[var(--bg-elevated)] px-3.5 py-1.5 text-[12px] font-medium hover:bg-[var(--bg-subtle)]"
                      >
                        暂不处理
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {subTab === "share" && (
            <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
              <div className="rounded-[20px] border bg-[var(--bg-surface)] p-6 space-y-5" data-trust-zone>
                <div>
                  <h2 className="text-[16px] font-bold">生成免登录临时阅读链接</h2>
                  <p className="mt-1 text-[12.5px] text-[var(--ink-muted)]">
                    对方无需注册账号即可清爽阅读本篇正文；内部批注、草稿版本和团队目录会自动隐藏。
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Clock className="h-4 w-4 text-[var(--accent)]" />
                      有效时长
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      {ttlHours} 小时（{Math.round((ttlHours / 24) * 10) / 10} 天）
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={720}
                    value={ttlHours}
                    onChange={(e) => setTtlHours(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[var(--bg-subtle)] accent-[var(--accent)]"
                  />
                  <div className="flex justify-between text-[11px] text-[var(--ink-muted)]">
                    <span>1 小时</span>
                    <span>默认 72 小时</span>
                    <span>上限 720 小时（30 天）</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 rounded-[12px] border bg-[var(--bg-code)] p-3">
                  <span className="flex-1 truncate font-mono text-[12px]">
                    {window.location.origin}/preview/demo-token
                  </span>
                  <button
                    onClick={async () => {
                      await copyToClipboard(`${window.location.origin}/preview/demo-token`);
                      toast("已复制临时阅读链接");
                    }}
                    className="flex items-center gap-1 rounded-full border bg-[var(--bg-elevated)] px-3 py-1 text-[12px] font-medium"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    复制
                  </button>
                  <Link
                    to="/preview/demo-token"
                    className="flex items-center gap-1 rounded-full bg-[var(--accent)] px-3.5 py-1 text-[12px] font-semibold text-white"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    立即预览
                  </Link>
                </div>
              </div>

              {/* 实时外链预览卡片示意 */}
              <div className="overflow-hidden rounded-[20px] border bg-[var(--bg-surface)] p-5 space-y-3">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="flex items-center gap-1.5 font-semibold text-[var(--signal-ink)]">
                    <ShieldCheck className="h-4 w-4 text-[var(--signal)]" />
                    外部访客可见效果
                  </span>
                  <span className="font-mono text-[10.5px] text-[var(--ink-muted)]">TTL {ttlHours}h</span>
                </div>
                <div className="rounded-[14px] border bg-[var(--bg-elevated)] p-4 space-y-2">
                  <div className="text-[14px] font-bold">{doc.title}</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">{doc.space} · {doc.version} · 只读</div>
                  <div className="h-2 w-4/5 rounded bg-[var(--bg-subtle)]" />
                  <div className="h-2 w-full rounded bg-[var(--bg-subtle)]" />
                  <div className="h-2 w-3/5 rounded bg-[var(--bg-subtle)]" />
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  内部批注、草稿版本、团队目录与成员名单均已自动剥离。
                </div>
              </div>
            </div>
          )}

          {subTab === "ingest" && (
            <div className="grid gap-3.5 md:grid-cols-3">
              {[
                {
                  icon: UploadCloud,
                  title: "导入 Obsidian ZIP",
                  desc: "自动识别 Markdown 目录、图片附件和双向链接关系。",
                  btn: "选择 ZIP 包",
                  msg: "演示模式：已模拟导入 342 篇笔记与 18 张图片",
                  color: "#4f6ef7",
                },
                {
                  icon: Globe,
                  title: "抓取网页入库",
                  desc: "粘贴公开文档或文章链接，自动提取正文转为可编辑知识。",
                  btn: "输入网页地址",
                  msg: "演示模式：已将示例网页加入解析队列",
                  color: "#0d9488",
                },
                {
                  icon: FileText,
                  title: "Markdown 批量上传",
                  desc: "拖拽多份 `.md` 文档并自动生成空间分类与版本快照。",
                  btn: "选择 Markdown",
                  msg: "演示模式：已批量导入 16 份文档",
                  color: "#d96b43",
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.title} className="flex flex-col justify-between rounded-[18px] border bg-[var(--bg-surface)] p-5 space-y-4">
                    <div className="space-y-2">
                      <div
                        style={{ backgroundColor: `${card.color}18`, color: card.color }}
                        className="flex h-10 w-10 items-center justify-center rounded-xl"
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-[14.5px] font-bold">{card.title}</h3>
                      <p className="text-[12.5px] leading-relaxed text-[var(--ink-2)]">{card.desc}</p>
                    </div>
                    <button
                      onClick={() => toast(card.msg)}
                      className="w-fit rounded-full border bg-[var(--bg-elevated)] px-3.5 py-1.5 text-[12px] font-medium hover:border-[var(--accent)]"
                    >
                      {card.btn}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 右列：智能问答 / 大纲与关联上下文（消灭右侧空白） */}
      {qaOpen ? (
        <aside className="flex w-[320px] shrink-0 flex-col border-l bg-[var(--bg-surface)]">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-[var(--accent)]" />
              <span className="text-[13.5px] font-bold">知识库智能问答</span>
            </div>
            <button onClick={() => setQaOpen(false)} className="text-[12px] text-[var(--ink-muted)] hover:text-[var(--ink)]">
              收起
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {qaMessages.map((m, i) => (
              <div
                key={i}
                className={cn(
                  "rounded-[14px] px-3 py-2.5 text-[12.5px] leading-relaxed",
                  m.role === "user" ? "mr-4 bg-[var(--accent)] text-white" : "ml-2 border bg-[var(--bg-elevated)]",
                )}
              >
                {m.role === "ai" ? <Markdown>{m.text}</Markdown> : m.text}
              </div>
            ))}
          </div>
          <div className="border-t p-3">
            <div className="flex gap-1.5 rounded-full border bg-[var(--bg-elevated)] p-1.5 pl-3">
              <input
                value={qaInput}
                onChange={(e) => setQaInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleQa()}
                placeholder="输入问题…"
                className="flex-1 bg-transparent text-[12.5px] outline-none"
              />
              <button
                onClick={handleQa}
                className="rounded-full bg-[var(--accent)] px-3 py-1 text-[12px] font-semibold text-white"
              >
                提问
              </button>
            </div>
          </div>
        </aside>
      ) : (
        <aside className="hidden xl:flex w-[264px] shrink-0 flex-col justify-between bg-[var(--bg-surface)]/55 px-5 py-6 overflow-y-auto border-l border-[var(--line)]/65">
          <div className="space-y-7">
            {/* 可点击滚动高亮目录大纲 */}
            <DocTocRail
              markdown={body}
              scrollContainerRef={docScrollRef}
              layoutId="kb-toc-active"
            />

            {/* 极简无框属性清单（hairline 分隔，消灭套娃小边框） */}
            <div className="space-y-2.5 border-t border-[var(--line)]/70 pt-5 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--ink-muted)]">空间</span>
                <span className="truncate font-medium text-[var(--ink)]">{doc.space}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--ink-muted)]">版本</span>
                <span className="font-mono font-semibold text-[var(--ink)]">{doc.version}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--ink-muted)]">更新</span>
                <span className="text-[var(--ink-2)]">{doc.updatedAt}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--ink-muted)]">负责人</span>
                <span className="font-medium text-[var(--ink)]">{doc.owner}</span>
              </div>
            </div>

            {/* 轻量无框关联入口 */}
            <div className="space-y-1 border-t border-[var(--line)]/70 pt-5">
              <div className="mb-2 text-[11px] font-semibold text-[var(--ink-muted)]">关联协作</div>
              <Link
                to="/app/canvas"
                className="flex items-center justify-between rounded-lg px-2 py-1.5 -mx-2 text-[12px] text-[var(--ink-2)] transition-colors hover:bg-[var(--bg-subtle)]/75 hover:text-[var(--ink)]"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Workflow className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                  <span className="truncate">发版前双内核联调室</span>
                </span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-50" />
              </Link>
              <button
                type="button"
                onClick={() => setSubTab("proposals")}
                className="flex w-[calc(100%+16px)] items-center justify-between rounded-lg px-2 py-1.5 -mx-2 text-[12px] text-[var(--ink-2)] transition-colors hover:bg-[var(--bg-subtle)]/75 hover:text-[var(--ink)]"
              >
                <span className="flex items-center gap-2">
                  <GitCompareArrows className="h-3.5 w-3.5 text-[var(--warn)]" />
                  <span>待审 AI 修订</span>
                </span>
                <span className="rounded-full bg-[var(--warn-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--warn)]">2</span>
              </button>
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--line)]/70 pt-5">
            <button
              onClick={() => setQaOpen(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[var(--accent-soft)] py-2 text-[12px] font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90"
            >
              <Sparkles className="h-3.5 w-3.5" />
              基于本文提问
            </button>
            <Link
              to="/preview/demo-token"
              className="flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[12px] font-medium text-[var(--ink-2)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[var(--signal)]" />
              打开外链预览
            </Link>
          </div>
        </aside>
      )}
    </div>
  );
}
