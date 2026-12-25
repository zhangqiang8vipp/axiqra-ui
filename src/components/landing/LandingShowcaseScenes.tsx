import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  FileCode2,
  FileDiff,
  FolderGit2,
  FolderOpen,
  GitBranch,
  Globe2,
  History,
  Layers,
  ListTree,
  Lock,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Unlock,
  Upload,
  Zap,
} from "lucide-react";
import { AgentIcon } from "@/components/AgentAvatar";
import { AgentSilkRibbon, MODEL_RIBBONS } from "@/components/canvas/agentBrandTheme";
import type { ModelBrand } from "@/data/mockData";
import type { FxTier, FxTierPreference, GpuInfo } from "@/lib/gpuTier";
import { THEME_PRESETS, type ThemePresetId } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** 通用纯圆头像 + 右下角唯一 AI 品牌 SVG 徽标 */
function AvatarOrb({
  initial,
  hue,
  brand,
  size = 34,
  badge = true,
  className,
}: {
  initial: string;
  hue: string;
  brand?: ModelBrand;
  size?: number;
  badge?: boolean;
  className?: string;
}) {
  const badgeSize = Math.max(15, Math.round(size * 0.44));
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <div
        className="flex h-full w-full items-center justify-center rounded-full font-bold text-white shadow-sm"
        style={{ backgroundColor: hue, fontSize: Math.round(size * 0.39) }}
      >
        {initial}
      </div>
      {badge && brand && (
        <span
          className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full border-2 border-[var(--bg-surface)] bg-[var(--bg-elevated)] shadow-xs"
          style={{ width: badgeSize, height: badgeSize }}
        >
          <AgentIcon brand={brand} size={Math.max(9, badgeSize - 6)} />
        </span>
      )}
    </div>
  );
}

const BRAND_LABELS: Record<ModelBrand, string> = {
  claude: "Claude Opus",
  openai: "GPT-5 Codex",
  gemini: "Gemini 2.5 Pro",
  deepseek: "DeepSeek R1",
};

const BRAND_ORDER: ModelBrand[] = ["claude", "openai", "gemini", "deepseek"];

/* =========================================================================
 * 01 / 消息协作 —— 无外框铺满，真实可点会话/思考折叠/单分栏Diff/拍板/改自己模型
 * ========================================================================= */
interface SessionDemo {
  id: string;
  title: string;
  sub: string;
  time: string;
  unread: number;
  init: string;
  hue: string;
  brand: ModelBrand;
  tag: "协作室" | "群聊" | "私聊";
  prompt: string;
  peerName: string;
  peerInit: string;
  peerHue: string;
  peerBrand: ModelBrand;
  peerReply: string;
  cmd: string;
  summaryDoc: string;
}

const CHAT_SESSIONS: SessionDemo[] = [
  {
    id: "s1",
    title: "发版前双内核联调室",
    sub: "林知遥 · 已提交差异 +5 -3",
    time: "刚刚",
    unread: 3,
    init: "林",
    hue: "#2563eb",
    brand: "claude",
    tag: "协作室",
    prompt: "核对临时预览链接有效期上限，同步修改文案与隔离说明，并请边界复核。",
    peerName: "陈明轩",
    peerInit: "陈",
    peerHue: "#059669",
    peerBrand: "gemini",
    peerReply: "已检索 3 篇关联规范：《临时分享规范》仍标注旧上限「7 天」，建议随本次发版自动修订。",
    cmd: "go test ./internal/kb -run TestPreviewLink",
    summaryDoc: "《发版手册 v24》",
  },
  {
    id: "s2",
    title: "知识库外链安全评审",
    sub: "苏清禾 · DeepSeek R1 复核完成",
    time: "14:22",
    unread: 1,
    init: "苏",
    hue: "#7c3aed",
    brand: "deepseek",
    tag: "群聊",
    prompt: "确认免登录只读链接在服务端是否彻底剥离内部批注与草稿历史。",
    peerName: "苏清禾",
    peerInit: "苏",
    peerHue: "#7c3aed",
    peerBrand: "deepseek",
    peerReply: "已完成边界用例回归：空 Token、过期 Token、跨租户 ID 全部返回 403 且零批注泄漏。",
    cmd: "go test ./internal/kb -run TestShareIsolation",
    summaryDoc: "《外链隔离白皮书》",
  },
  {
    id: "s3",
    title: "Obsidian 笔记迁移群",
    sub: "已解析 342 个双链并修复断链",
    time: "13:58",
    unread: 0,
    init: "陈",
    hue: "#059669",
    brand: "gemini",
    tag: "群聊",
    prompt: "导入本季度研发复盘目录，自动修复重命名后的双向引用断链。",
    peerName: "陈明轩",
    peerInit: "陈",
    peerHue: "#059669",
    peerBrand: "gemini",
    peerReply: "342 个双链全部映射完成，19 个冲突标题已保留原路径别名并写入迁移报告。",
    cmd: "axiqra kb import --source=obsidian --fix-links",
    summaryDoc: "《迁移验收报告》",
  },
  {
    id: "s4",
    title: "周致远",
    sub: "我的节点晚上离线，重连后同步",
    time: "12:40",
    unread: 2,
    init: "周",
    hue: "#b45309",
    brand: "openai",
    tag: "私聊",
    prompt: "帮我看下今晚回归节点离线后的重连队列是否会重复投递任务。",
    peerName: "周致远",
    peerInit: "周",
    peerHue: "#b45309",
    peerBrand: "openai",
    peerReply: "已开启幂等去重键，离线窗口内任务挂起待心跳恢复后按序拉取，零重复执行。",
    cmd: "go test ./internal/relay -run TestIdempotentQueue",
    summaryDoc: "《节点重连手册》",
  },
  {
    id: "s5",
    title: "新成员入职答疑",
    sub: "已汇总 5 个高频问题写入手册",
    time: "昨天",
    unread: 0,
    init: "林",
    hue: "#2563eb",
    brand: "claude",
    tag: "协作室",
    prompt: "整理本周新同学关于模型绑定与权限隔离的 5 个高频疑问，沉淀到入职手册。",
    peerName: "陆景川",
    peerInit: "陆",
    peerHue: "#be123c",
    peerBrand: "deepseek",
    peerReply: "已补充「他人节点只读锁定原因」与「CLI/ACP 快速接入」两节图解。",
    cmd: "axiqra kb publish --doc=onboarding-v9",
    summaryDoc: "《新成员入职指南》",
  },
];

const CHAT_FILES = [
  { file: "preview/banner.tsx", add: "+5", del: "-3", oldLine: "const label = `TTL=${hours}h (read-only token)`;", newLine: "const label = `临时只读链接 · 将于 ${expireAt} 自动失效`;" },
  { file: "docs/发版手册 v24.md", add: "+18", del: "-2", oldLine: "- 默认外链有效期：7 天", newLine: "+ 默认外链有效期：72 小时（最长 720 小时 / 30 天）" },
  { file: "internal/kb/preview.go", add: "+9", del: "-4", oldLine: "if ttl > 7*24*time.Hour { return ErrTooLong }", newLine: "if ttl > MaxPreviewTTL { return ErrPreviewTTLExceeded }" },
];

export function ChatScene() {
  const [filter, setFilter] = useState<"全部" | "协作室" | "群聊" | "私聊">("全部");
  const [sessionId, setSessionId] = useState("s1");
  const [thinkOpen, setThinkOpen] = useState(false);
  const [diffMode, setDiffMode] = useState<"unified" | "split">("unified");
  const [decision, setDecision] = useState<number>(0);
  const [selfBrand, setSelfBrand] = useState<ModelBrand>("claude");
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [sentNote, setSentNote] = useState("");
  const [draft, setDraft] = useState("");

  const visibleSessions = filter === "全部" ? CHAT_SESSIONS : CHAT_SESSIONS.filter((s) => s.tag === filter);
  const current = CHAT_SESSIONS.find((s) => s.id === sessionId) ?? CHAT_SESSIONS[0];
  const activeFile = CHAT_FILES[activeFileIdx];

  const handleSend = () => {
    const t = draft.trim();
    if (!t) return;
    setSentNote(t);
    setDraft("");
  };

  const cycleSelfBrand = () => {
    const idx = BRAND_ORDER.indexOf(selfBrand);
    setSelfBrand(BRAND_ORDER[(idx + 1) % BRAND_ORDER.length]);
  };

  return (
    <div className="grid w-full grid-cols-1 overflow-hidden rounded-[22px] border bg-[var(--bg-surface)]/80 shadow-[var(--shadow-float)] lg:grid-cols-[248px_minmax(0,1fr)_236px]">
      {/* 左栏：可真实切换的会话列表 */}
      <aside className="flex flex-col border-b lg:border-b-0 lg:border-r bg-[var(--bg-surface)]/65 p-4">
        <div className="flex items-center justify-between pb-3">
          <div>
            <div className="text-[13.5px] font-bold">消息</div>
            <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">12,480 会话</div>
          </div>
          <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-ink)]">可交互</span>
        </div>

        <div className="mb-2.5 flex items-center gap-1.5 rounded-[10px] border bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] text-[var(--ink-muted)]">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">搜会话、摘要或成员...</span>
        </div>

        <div className="mb-3 flex flex-wrap gap-1.5">
          {(["全部", "协作室", "群聊", "私聊"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold transition-colors",
                filter === t
                  ? "bg-[var(--ink)] text-[var(--bg-canvas)]"
                  : "bg-[var(--bg-subtle)] text-[var(--ink-2)] hover:text-[var(--ink)]",
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-1">
          {visibleSessions.map((s) => {
            const active = s.id === current.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSessionId(s.id);
                  setSentNote("");
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-[12px] px-2.5 py-2.5 text-left transition-colors",
                  active ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--bg-subtle)]/75",
                )}
              >
                <AvatarOrb initial={s.init} hue={s.hue} brand={s.brand} size={34} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[12px] font-bold">{s.title}</span>
                    <span className="shrink-0 text-[9.5px] text-[var(--ink-muted)] tabular-nums">{s.time}</span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[10.5px] text-[var(--ink-muted)]">{s.sub}</span>
                    {s.unread > 0 && !active && (
                      <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[9.5px] font-bold text-[var(--ink-on-accent)]">
                        {s.unread}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* 中栏：真实消息流（本人居左、他人居右） */}
      <div className="flex min-w-0 flex-col bg-[var(--bg-canvas)]/30">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-[var(--bg-surface)]/55 px-5 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <AvatarOrb initial={current.init} hue={current.hue} brand={current.brand} size={30} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[13.5px] font-bold">{current.title}</span>
                <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-ink)]">{current.tag}</span>
              </div>
              <div className="text-[10.5px] text-[var(--ink-muted)]">关联沉淀：{current.summaryDoc} · 本人模型可点击切换</div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--signal-soft)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--signal-ink)]">
            <Check className="h-3 w-3" />
            自动沉淀中
          </span>
        </div>

        <div className="flex-1 space-y-4 px-5 py-5 sm:px-7">
          {/* 本人居左 */}
          <div className="flex items-start gap-2.5 max-w-[82%]">
            <AvatarOrb initial="林" hue="#2563eb" badge={false} size={30} />
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-[10.5px] text-[var(--ink-muted)]">
                <span className="font-semibold text-[var(--ink)]">林知遥</span>
                <span className="tabular-nums">14:18</span>
              </div>
              <div className="rounded-[15px] rounded-tl-[4px] border bg-[var(--accent-soft)] px-4 py-2.5 text-[12.5px] leading-relaxed">
                {current.prompt}{" "}
                <span className="inline-flex items-center gap-1 rounded-full border bg-[var(--bg-surface)] px-2 py-0.5 text-[10.5px] font-semibold shadow-xs">
                  <AgentIcon brand={current.peerBrand} size={11} />
                  {current.peerName} · 节点复核
                </span>
              </div>
            </div>
          </div>

          {/* 本人智能体居左：单张丝带融合卡片 */}
          <div className="flex items-start gap-2.5 max-w-[92%]">
            <AvatarOrb initial="林" hue="#2563eb" brand={selfBrand} size={30} />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                <span className="font-semibold">林知遥</span>
                <button
                  type="button"
                  onClick={cycleSelfBrand}
                  className="inline-flex items-center gap-1 rounded-full border bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[10.5px] font-semibold transition-colors hover:border-[var(--accent)]"
                  title="点击切换本人接入的模型"
                >
                  <AgentIcon brand={selfBrand} size={11} />
                  {BRAND_LABELS[selfBrand]}
                  <ChevronDown className="h-3 w-3 text-[var(--ink-muted)]" />
                </button>
              </div>

              <div className="overflow-hidden rounded-[16px] border bg-[var(--bg-elevated)] shadow-xs">
                <div
                  className="h-[2.5px] transition-all duration-300"
                  style={{ background: `linear-gradient(90deg, ${MODEL_RIBBONS[selfBrand].from}, ${MODEL_RIBBONS[selfBrand].mid}, ${MODEL_RIBBONS[selfBrand].to})` }}
                />
                <div className="space-y-2.5 p-3.5">
                  <div className="flex flex-wrap items-center gap-2 text-[10.5px]">
                    <button
                      type="button"
                      onClick={() => setThinkOpen((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-subtle)] px-2 py-1 font-medium text-[var(--ink-2)] hover:text-[var(--ink)]"
                    >
                      <Sparkles className="h-3 w-3" style={{ color: MODEL_RIBBONS[selfBrand].accent }} />
                      思考过程 · 2.4s
                      <ChevronRight className={cn("h-3 w-3 transition-transform", thinkOpen && "rotate-90")} />
                    </button>
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-code)] px-2 py-1 font-mono text-[10px]">
                      <Terminal className="h-2.5 w-2.5 text-[var(--signal)]" />
                      {current.cmd}
                      <span className="rounded bg-[var(--signal-soft)] px-1 text-[9px] font-bold text-[var(--signal-ink)]">exit 0</span>
                    </span>
                  </div>

                  <AnimatePresence initial={false}>
                    {thinkOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="rounded-[10px] border border-dashed bg-[var(--bg-subtle)]/55 px-3 py-2 text-[11px] leading-relaxed text-[var(--ink-2)]">
                          1. 检索配置常量 `MaxPreviewTTL` 与前端提示文案；2. 确认服务端隔离内部批注与草稿历史；3. 生成最小 Diff 并附上回归测试结果。
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Diff 块（真实可切单栏/分栏，跟随右侧文件选择联动！） */}
                  <div className="overflow-hidden rounded-[10px] border bg-[var(--bg-code)]">
                    <div className="flex items-center justify-between border-b bg-[var(--bg-subtle)]/70 px-3 py-1.5 text-[10.5px]">
                      <span className="inline-flex items-center gap-1.5 font-mono font-semibold">
                        <FileDiff className="h-3.5 w-3.5" style={{ color: MODEL_RIBBONS[selfBrand].accent }} />
                        {activeFile.file}
                        <span className="text-[var(--diff-add-ink)]">{activeFile.add}</span>
                        <span className="text-[var(--diff-del-ink)]">{activeFile.del}</span>
                      </span>
                      <div className="flex gap-1 text-[10px]">
                        {(
                          [
                            { id: "unified", label: "单栏" },
                            { id: "split", label: "分栏" },
                          ] as const
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setDiffMode(m.id)}
                            className={cn(
                              "rounded px-2 py-0.5 font-medium transition-colors",
                              diffMode === m.id
                                ? "bg-[var(--bg-surface)] text-[var(--ink)] font-semibold shadow-xs"
                                : "text-[var(--ink-muted)] hover:text-[var(--ink)]",
                            )}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {diffMode === "unified" ? (
                      <div className="p-2.5 font-mono text-[10.5px] leading-[1.6]">
                        <div className="rounded bg-[var(--diff-del-bg,rgba(239,68,68,0.1))] px-2 text-[var(--diff-del-ink)]">- {activeFile.oldLine}</div>
                        <div className="rounded bg-[var(--diff-add-bg,rgba(16,185,129,0.12))] px-2 text-[var(--diff-add-ink)]">+ {activeFile.newLine}</div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-px bg-[var(--line)] sm:grid-cols-2 font-mono text-[10.5px] leading-[1.55]">
                        <div className="bg-[var(--diff-del-bg,rgba(239,68,68,0.08))] px-2.5 py-2 text-[var(--diff-del-ink)]">{activeFile.oldLine}</div>
                        <div className="bg-[var(--diff-add-bg,rgba(16,185,129,0.1))] px-2.5 py-2 text-[var(--diff-add-ink)]">{activeFile.newLine}</div>
                      </div>
                    )}
                  </div>

                  {/* 人工拍板决策条（点击实时切换选中态） */}
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3 text-[10.5px]">
                    {[
                      `1 采纳并写入${current.summaryDoc}`,
                      "2 仅保留草稿暂不发布",
                      `3 转交 ${current.peerName} 复核`,
                    ].map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setDecision(idx)}
                        className={cn(
                          "flex items-center gap-1.5 rounded-[10px] border px-2.5 py-2 text-left transition-all",
                          decision === idx
                            ? "border-[var(--signal)]/50 bg-[var(--signal-soft)] font-semibold text-[var(--signal-ink)]"
                            : "bg-[var(--bg-surface)] text-[var(--ink-2)] hover:border-[var(--line-strong)]",
                        )}
                      >
                        {decision === idx && <Check className="h-3 w-3 shrink-0" />}
                        <span className="truncate">{opt}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 他人智能体居右（只读锁定 🔒） */}
          <div className="ml-auto flex flex-row-reverse items-start gap-2.5 max-w-[78%]">
            <AvatarOrb initial={current.peerInit} hue={current.peerHue} brand={current.peerBrand} size={30} />
            <div className="space-y-1 text-right min-w-0">
              <div className="flex flex-row-reverse items-center gap-1.5 text-[10.5px] text-[var(--ink-muted)]">
                <span className="font-semibold text-[var(--ink)]">{current.peerName}</span>
                <span className="inline-flex items-center gap-1 rounded-full border bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px]" title="他人节点模型不可改写">
                  <Lock className="h-2.5 w-2.5" />
                  <AgentIcon brand={current.peerBrand} size={10} />
                  {BRAND_LABELS[current.peerBrand]}
                </span>
                <span className="tabular-nums">14:21</span>
              </div>
              <div className="inline-block rounded-[15px] rounded-tr-[4px] border bg-[var(--bg-elevated)] px-4 py-2.5 text-left text-[12px] shadow-xs">
                {current.peerReply}
              </div>
            </div>
          </div>

          {sentNote && (
            <div className="flex items-start gap-2.5 max-w-[75%]">
              <AvatarOrb initial="林" hue="#2563eb" badge={false} size={30} />
              <div className="rounded-[15px] rounded-tl-[4px] border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-2 text-[12px]">
                {sentNote}
              </div>
            </div>
          )}
        </div>

        {/* 底部可真实发送的输入框 */}
        <div className="border-t bg-[var(--bg-surface)]/65 px-5 py-3">
          <div className="flex items-center gap-2 rounded-[12px] border bg-[var(--bg-elevated)] px-3 py-2 text-[12px]">
            <span className="shrink-0 rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--ink-2)]">@ 提及</span>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSend();
              }}
              placeholder={`试着输入一句话回车发送（当前：${BRAND_LABELS[selfBrand]}）...`}
              className="min-w-0 flex-1 bg-transparent text-[12px] outline-none placeholder:text-[var(--ink-muted)]"
            />
            <button
              type="button"
              onClick={handleSend}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent)] px-3.5 py-1 text-[11px] font-semibold text-[var(--ink-on-accent)]"
            >
              <Send className="h-3 w-3" />
              发送
            </button>
          </div>
        </div>
      </div>

      {/* 右栏：点击切换中间 Diff 块 */}
      <aside className="flex flex-col border-t lg:border-t-0 lg:border-l bg-[var(--bg-surface)]/65 p-4 gap-3">
        <div className="text-[11.5px] font-bold">本次涉及改动</div>
        <div className="space-y-2">
          {CHAT_FILES.map((f, idx) => (
            <button
              key={f.file}
              type="button"
              onClick={() => setActiveFileIdx(idx)}
              className={cn(
                "w-full rounded-[12px] border p-3 text-left text-[11.5px] transition-all",
                activeFileIdx === idx
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]/55 shadow-xs"
                  : "bg-[var(--bg-elevated)] hover:border-[var(--line-strong)]",
              )}
            >
              <div className="flex items-center gap-1.5 font-mono font-semibold truncate">
                <FileCode2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                <span className="truncate">{f.file}</span>
              </div>
              <div className="mt-1 flex gap-2 font-mono text-[10.5px]">
                <span className="text-[var(--diff-add-ink)]">{f.add}</span>
                <span className="text-[var(--diff-del-ink)]">{f.del}</span>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-auto rounded-[13px] border bg-[var(--signal-soft)]/55 p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-[var(--signal-ink)]">
            <Globe2 className="h-3.5 w-3.5" />
            结论已联动知识库
          </div>
          <div className="text-[10.5px] leading-relaxed text-[var(--ink-2)]">
            决策项：{decision === 0 ? `已采纳写入 ${current.summaryDoc}` : decision === 1 ? "已保留草稿" : `等待 ${current.peerName} 复核`}
          </div>
        </div>
      </aside>
    </div>
  );
}

/* =========================================================================
 * 02 / 蜂群编排 —— 修复重叠 + 点击任意节点圆球切换右侧丝带详情卡 + 本人模型可实时切换
 * ========================================================================= */
interface OrbDef {
  id: string;
  x: number;
  y: number;
  label: string;
  owner: string;
  handle: string;
  isSelf?: boolean;
  initial: string;
  hue: string;
  brand: ModelBrand;
  state: "done" | "active" | "pending";
  progress: number;
  live?: string;
  steps: Array<{ t: string; done: boolean }>;
  msg: string;
}

const INITIAL_SWARM_ORBS: OrbDef[] = [
  { id: "root", x: 500, y: 62, label: "总控拆解", owner: "林知遥", handle: "@lin-master", isSelf: true, initial: "林", hue: "#2563eb", brand: "claude", state: "done", progress: 100, steps: [{ t: "解析发版目标与依赖", done: true }, { t: "并行派发 3 条组长分支", done: true }, { t: "监听驳回回环计数", done: true }], msg: "林知遥：全部子分支已对齐 v24 验收基线。" },
  { id: "rev", x: 200, y: 184, label: "评审组长", owner: "苏清禾", handle: "@su-lead", initial: "苏", hue: "#7c3aed", brand: "deepseek", state: "done", progress: 100, steps: [{ t: "聚合安全审计项", done: true }, { t: "验证空 Token 边界用例", done: true }], msg: "苏清禾：评审组全部绿色通过。" },
  { id: "kb", x: 500, y: 184, label: "知识组长", owner: "陈明轩", handle: "@chen-kb", initial: "陈", hue: "#059669", brand: "gemini", state: "done", progress: 100, steps: [{ t: "比对旧规范冲突", done: true }, { t: "分派文案润色节点", done: true }], msg: "陈明轩：发现 1 处旧上限「7 天」待同步。" },
  { id: "be", x: 800, y: 184, label: "后端组长", owner: "林知遥", handle: "@lin-be", isSelf: true, initial: "林", hue: "#2563eb", brand: "claude", state: "done", progress: 100, steps: [{ t: "隔离工作树初始化", done: true }, { t: "汇总压测与迁移状态", done: true }], msg: "林知遥：若放行驳回将沿右侧外缘零交叉回环至此。" },
  { id: "w1", x: 96, y: 318, label: "合规审计", owner: "陆景川", handle: "@lu-audit", initial: "陆", hue: "#be123c", brand: "deepseek", state: "done", progress: 100, steps: [{ t: "SM2/SM4 边界扫描", done: true }, { t: "输出零高危报告", done: true }], msg: "陆景川：未发现硬编码或越权路径。" },
  { id: "w2", x: 226, y: 318, label: "边界用例", owner: "苏清禾", handle: "@su-case", initial: "苏", hue: "#7c3aed", brand: "openai", state: "done", progress: 100, steps: [{ t: "构造 18 组过期外链用例", done: true }, { t: "全部断言通过", done: true }], msg: "苏清禾：403 拦截与批注隔离全部验证。" },
  { id: "w3", x: 368, y: 318, label: "文案润色", owner: "沈予安", handle: "@shen-copy", initial: "沈", hue: "#0f766e", brand: "claude", state: "active", progress: 68, live: "润色外链措辞...", steps: [{ t: "提取外链提示文案", done: true }, { t: "对齐品牌语气与可读性", done: false }, { t: "回写 preview/banner.tsx", done: false }], msg: "沈予安：正在收敛 72h 失效倒计时表述。" },
  { id: "w4", x: 496, y: 318, label: "双链校验", owner: "沈予安", handle: "@shen-link", initial: "沈", hue: "#0f766e", brand: "gemini", state: "done", progress: 100, steps: [{ t: "扫描 342 个双链引用", done: true }, { t: "自动修复 19 条断链", done: true }], msg: "沈予安：全库图谱零死链。" },
  { id: "w5", x: 626, y: 318, label: "旧文扫描", owner: "陈明轩", handle: "@chen-scan", initial: "陈", hue: "#059669", brand: "gemini", state: "done", progress: 100, steps: [{ t: "定位历史 7 天表述", done: true }, { t: "生成 AI 修订建议", done: true }], msg: "陈明轩：已生成 3 处自动对比建议。" },
  { id: "w6", x: 754, y: 318, label: "并发压测", owner: "苏清禾", handle: "@su-load", initial: "苏", hue: "#7c3aed", brand: "openai", state: "done", progress: 100, steps: [{ t: "模拟 21,000 中继心跳", done: true }, { t: "P99 延迟 18ms", done: true }], msg: "苏清禾：吞吐稳定 29.3k/s 零丢包。" },
  { id: "w7", x: 878, y: 318, label: "SQL 迁移", owner: "林知遥", handle: "@lin-node-2", isSelf: true, initial: "林", hue: "#2563eb", brand: "openai", state: "active", progress: 78, live: "校验索引回滚...", steps: [{ t: "拉取隔离工作树 wt/sql-idx", done: true }, { t: "执行迁移脚本与回滚校验", done: true }, { t: "回传压测指标至人工放行", done: false }], msg: "林知遥：复合索引命中率 99.4%，待文案收尾放行。" },
  { id: "gate", x: 500, y: 468, label: "人工放行", owner: "林知遥", handle: "@lin-gate", isSelf: true, initial: "林", hue: "#2563eb", brand: "claude", state: "pending", progress: 40, live: "等 2 项收尾放行", steps: [{ t: "收集全部子分支产物", done: false }, { t: "人工确认或驳回重审", done: false }], msg: "林知遥：点此节点后可随时审阅差异并放行。" },
  { id: "pub", x: 500, y: 560, label: "归档发布", owner: "陈明轩", handle: "@chen-pub", initial: "陈", hue: "#059669", brand: "gemini", state: "pending", progress: 0, steps: [{ t: "固化《发版手册 v24》", done: false }, { t: "签发 72h 只读预览链接", done: false }], msg: "陈明轩：放行后立即自动发布归档。" },
];

const SWARM_EDGES: Array<{ from: string; to: string; active?: boolean }> = [
  { from: "root", to: "rev" },
  { from: "root", to: "kb" },
  { from: "root", to: "be" },
  { from: "rev", to: "w1" },
  { from: "rev", to: "w2" },
  { from: "kb", to: "w3", active: true },
  { from: "kb", to: "w4" },
  { from: "kb", to: "w5" },
  { from: "be", to: "w6" },
  { from: "be", to: "w7", active: true },
  { from: "w1", to: "gate" },
  { from: "w2", to: "gate" },
  { from: "w3", to: "gate", active: true },
  { from: "w4", to: "gate" },
  { from: "w5", to: "gate" },
  { from: "w6", to: "gate" },
  { from: "w7", to: "gate", active: true },
  { from: "gate", to: "pub" },
];

export function SwarmScene() {
  const [orbs, setOrbs] = useState<OrbDef[]>(INITIAL_SWARM_ORBS);
  const [selectedId, setSelectedId] = useState("w7");
  const [view, setView] = useState<"tree" | "cards">("tree");
  const byId = Object.fromEntries(orbs.map((n) => [n.id, n]));
  const selected = byId[selectedId] ?? orbs[0];
  const selRibbon = MODEL_RIBBONS[selected.brand];

  const cycleNodeModel = (id: string) => {
    setOrbs((prev) =>
      prev.map((n) => {
        if (n.id !== id || !n.isSelf) return n;
        const idx = BRAND_ORDER.indexOf(n.brand);
        return { ...n, brand: BRAND_ORDER[(idx + 1) % BRAND_ORDER.length] };
      }),
    );
  };

  return (
    <div className="grid w-full grid-cols-1 overflow-hidden rounded-[22px] border bg-[var(--bg-canvas)]/45 shadow-[var(--shadow-float)] lg:min-h-[580px] lg:grid-cols-[minmax(0,1fr)_292px]">
      {/* 左侧全幅无边框点阵画布 */}
      <div className="relative flex flex-col overflow-hidden ax-dot-grid p-4">
        <div className="z-20 flex flex-wrap items-center justify-between gap-2 pb-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-[var(--bg-surface)]/92 px-3 py-1 text-[11px] font-semibold backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-[var(--signal)] ax-pulse-dot" />
              10/14 完成 · 2 条运行中
            </span>
            <span className="rounded-full border border-[#c26d0a]/35 bg-[var(--bg-surface)]/92 px-2.5 py-1 text-[10.5px] font-medium text-[#c26d0a]">
              ↻ 驳回重审 · 1/3
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-full border bg-[var(--bg-surface)]/92 p-0.5 text-[11px]">
            {(
              [
                { id: "tree", label: "蜂群树" },
                { id: "cards", label: "详情卡" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setView(m.id)}
                className={cn(
                  "rounded-full px-3 py-0.5 font-semibold transition-colors",
                  view === m.id ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]" : "text-[var(--ink-muted)]",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {view === "tree" ? (
          <div className="relative flex flex-1 items-center justify-center py-2">
            <div className="relative w-full max-w-[1040px] aspect-[1020/615]">
              <svg viewBox="0 0 1020 615" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
                <defs>
                  {SWARM_EDGES.map((e) => {
                    const a = byId[e.from];
                    const b = byId[e.to];
                    const color = e.active ? MODEL_RIBBONS[b.brand].accent : "#10b981";
                    return (
                      <linearGradient
                        key={`g-${e.from}-${e.to}`}
                        id={`lp-sw-${e.from}-${e.to}`}
                        gradientUnits="userSpaceOnUse"
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                      >
                        <stop offset="0%" stopColor={e.active ? "#d96b43" : "#10b981"} stopOpacity={e.active ? "0.95" : "0.52"} />
                        <stop offset="100%" stopColor={color} stopOpacity={e.active ? "1" : "0.75"} />
                      </linearGradient>
                    );
                  })}
                </defs>

                {SWARM_EDGES.map((e) => {
                  const a = byId[e.from];
                  const b = byId[e.to];
                  // 按实测节点高度起止：出线落在底部标题下沿外，入线止于头顶气泡或圆环上方，零交叉零遮挡
                  const y1 = a.y + 39;
                  const y2 = b.live ? b.y - 72 : b.y - 38;
                  const my = (y1 + y2) / 2;
                  const d = `M ${a.x} ${y1} C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${y2}`;
                  const pendingEdge = e.from === "gate" && e.to === "pub";
                  return (
                    <g key={`e-${e.from}-${e.to}`}>
                      <path
                        d={d}
                        fill="none"
                        stroke={pendingEdge ? "var(--line-strong)" : `url(#lp-sw-${e.from}-${e.to})`}
                        strokeWidth={e.active ? 2.4 : 1.7}
                        strokeDasharray={pendingEdge ? "4 5" : undefined}
                        opacity={pendingEdge ? 0.65 : e.active ? 1 : 0.72}
                      />
                      {e.active && (
                        <path
                          d={d}
                          fill="none"
                          stroke={MODEL_RIBBONS[b.brand].accent}
                          strokeWidth={2.6}
                          strokeLinecap="round"
                          className="ax-beam"
                        />
                      )}
                    </g>
                  );
                })}

                <path
                  d="M 534 468 L 952 468 Q 978 468 978 442 L 978 210 Q 978 184 952 184 L 832 184"
                  fill="none"
                  stroke="#c26d0a"
                  strokeWidth="1.8"
                  strokeDasharray="6 5"
                  opacity="0.78"
                />
                <polygon points="829,184 839,179 839,189" fill="#c26d0a" opacity="0.88" />
              </svg>

              <div
                className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#c26d0a]/50 bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[10px] font-bold text-[#c26d0a] shadow-xs whitespace-nowrap"
                style={{ left: `${(962 / 1020) * 100}%`, top: `${(326 / 615) * 100}%` }}
              >
                ↻ 驳回重审 · 1/3
              </div>

              {orbs.map((n) => {
                const r = MODEL_RIBBONS[n.brand];
                const isActive = n.state === "active";
                const isDone = n.state === "done";
                const isSel = n.id === selected.id;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setSelectedId(n.id)}
                    className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center focus:outline-none"
                    style={{ left: `${(n.x / 1020) * 100}%`, top: `${(n.y / 615) * 100}%` }}
                  >
                    {/* 实底不透明气泡（bg-[var(--bg-canvas)]），避免暗色极光主题下半透出连线 */}
                    {n.live && (
                      <div
                        className="absolute -top-[30px] z-30 flex items-center gap-1 rounded-full border bg-[var(--bg-canvas)] px-2.5 py-[3px] text-[9.5px] font-semibold leading-none text-[var(--ink)] shadow-sm whitespace-nowrap"
                        style={{ borderColor: isActive ? r.accent : "var(--line-strong)" }}
                      >
                        <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", isActive && "ax-pulse-dot")} style={{ backgroundColor: isActive ? r.accent : "#c26d0a" }} />
                        {n.live}
                      </div>
                    )}
                    {/* 外环丝带旋转光圈（对齐 SwarmOrbNode.tsx：运行中顺时针转环、头像逆时针抵消保持字正） */}
                    <div className="relative">
                      <div
                        style={
                          isActive
                            ? {
                                background: `conic-gradient(from 0deg, ${r.from}, ${r.mid}, ${r.to}, transparent 68%, ${r.from})`,
                              }
                            : {
                                background: isSel
                                  ? `linear-gradient(135deg, ${r.from}, ${r.mid}, ${r.to})`
                                  : isDone
                                    ? "#10b981"
                                    : "var(--line-strong)",
                              }
                        }
                        className={cn(
                          "flex h-[50px] w-[50px] items-center justify-center rounded-full p-[2.5px] transition-transform duration-150 group-hover:scale-105",
                          isActive && "animate-[ax-orbit-spin_2.2s_linear_infinite]",
                          isSel && "shadow-[0_0_0_4px_var(--accent-soft)]",
                        )}
                      >
                        <div className="h-full w-full rounded-full bg-[var(--bg-canvas)] p-[1.5px]">
                          <div
                            className={cn(
                              "flex h-full w-full items-center justify-center rounded-full text-[14.5px] font-extrabold text-white",
                              isActive && "animate-[ax-orbit-spin_2.2s_linear_infinite_reverse]",
                            )}
                            style={{ backgroundColor: n.hue }}
                          >
                            {n.initial}
                          </div>
                        </div>
                      </div>
                      {isDone && (
                        <span className="absolute -left-0.5 -top-0.5 flex h-[15px] w-[15px] items-center justify-center rounded-full border-[1.5px] border-[var(--bg-canvas)] bg-[#10b981] text-white">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                      <span className="absolute -bottom-0.5 -right-0.5 flex h-[20px] w-[20px] items-center justify-center rounded-full border-[1.5px] border-[var(--bg-canvas)] bg-[var(--bg-elevated)] shadow-xs">
                        <AgentIcon brand={n.brand} size={11} />
                      </span>
                    </div>
                    <span className="mt-1 rounded-full bg-[var(--bg-canvas)]/92 px-1.5 py-[1px] text-[10.5px] font-bold leading-tight whitespace-nowrap">
                      {n.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* 与蜂群树 100% 同步的 13 节点水平「丝带详细卡」DAG（同构节点、同状态转环、同外缘回环） */
          <div className="relative flex flex-1 items-center justify-center py-2">
            <div className="relative w-full max-w-[1040px] aspect-[1020/615]">
              {(() => {
                const POS: Record<string, { x: number; y: number; w: number; h: number }> = {
                  root: { x: 86, y: 300, w: 120, h: 106 },
                  rev: { x: 280, y: 106, w: 156, h: 52 },
                  kb: { x: 280, y: 298, w: 156, h: 52 },
                  be: { x: 280, y: 492, w: 156, h: 52 },
                  w1: { x: 524, y: 68, w: 162, h: 48 },
                  w2: { x: 524, y: 136, w: 162, h: 48 },
                  w3: { x: 524, y: 228, w: 162, h: 48 },
                  w4: { x: 524, y: 296, w: 162, h: 48 },
                  w5: { x: 524, y: 364, w: 162, h: 48 },
                  w6: { x: 524, y: 456, w: 162, h: 48 },
                  w7: { x: 524, y: 524, w: 162, h: 48 },
                  gate: { x: 774, y: 266, w: 160, h: 54 },
                  pub: { x: 774, y: 362, w: 160, h: 54 },
                };
                return (
                  <>
                    <svg viewBox="0 0 1020 615" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
                      <defs>
                        {SWARM_EDGES.map((e) => {
                          const pa = POS[e.from];
                          const pb = POS[e.to];
                          const color = e.active ? MODEL_RIBBONS[byId[e.to].brand].accent : "#10b981";
                          return (
                            <linearGradient
                              key={`dg-${e.from}-${e.to}`}
                              id={`lp-dg-${e.from}-${e.to}`}
                              gradientUnits="userSpaceOnUse"
                              x1={pa.x}
                              y1={pa.y}
                              x2={pb.x}
                              y2={pb.y}
                            >
                              <stop offset="0%" stopColor={e.active ? "#d96b43" : "#10b981"} stopOpacity={e.active ? "0.95" : "0.52"} />
                              <stop offset="100%" stopColor={color} stopOpacity={e.active ? "1" : "0.75"} />
                            </linearGradient>
                          );
                        })}
                      </defs>
                      {SWARM_EDGES.map((e) => {
                        const pa = POS[e.from];
                        const pb = POS[e.to];
                        const pendingEdge = e.from === "gate" && e.to === "pub";
                        let d: string;
                        if (pendingEdge) {
                          d = `M ${pa.x} ${pa.y + pa.h / 2} L ${pb.x} ${pb.y - pb.h / 2}`;
                        } else {
                          const x1 = pa.x + pa.w / 2;
                          const x2 = pb.x - pb.w / 2;
                          const mx = (x1 + x2) / 2;
                          d = `M ${x1} ${pa.y} C ${mx} ${pa.y}, ${mx} ${pb.y}, ${x2} ${pb.y}`;
                        }
                        return (
                          <g key={`de-${e.from}-${e.to}`}>
                            <path
                              d={d}
                              fill="none"
                              stroke={pendingEdge ? "var(--line-strong)" : `url(#lp-dg-${e.from}-${e.to})`}
                              strokeWidth={e.active ? 2.4 : 1.6}
                              strokeDasharray={pendingEdge ? "4 5" : undefined}
                              opacity={pendingEdge ? 0.7 : e.active ? 1 : 0.65}
                            />
                            {e.active && (
                              <path
                                d={d}
                                fill="none"
                                stroke={MODEL_RIBBONS[byId[e.to].brand].accent}
                                strokeWidth={2.5}
                                strokeLinecap="round"
                                className="ax-beam"
                              />
                            )}
                          </g>
                        );
                      })}
                      {/* 同步的外缘驳回重审回环（人工放行 → 后端组长） */}
                      <path
                        d="M 854 266 L 944 266 Q 970 266 970 292 L 970 562 Q 970 584 944 584 L 280 584 Q 280 584 280 520"
                        fill="none"
                        stroke="#c26d0a"
                        strokeWidth="1.7"
                        strokeDasharray="6 5"
                        opacity="0.78"
                      />
                      <polygon points="280,518 275,528 285,528" fill="#c26d0a" opacity="0.88" />
                    </svg>

                    <div
                      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#c26d0a]/50 bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[10px] font-bold text-[#c26d0a] shadow-xs whitespace-nowrap"
                      style={{ left: `${(620 / 1020) * 100}%`, top: `${(584 / 615) * 100}%` }}
                    >
                      ↻ 驳回重审 · 1/3
                    </div>

                    {orbs.map((n) => {
                      const p = POS[n.id];
                      const r = MODEL_RIBBONS[n.brand];
                      const isActive = n.state === "active";
                      const isDone = n.state === "done";
                      const isSel = n.id === selected.id;
                      if (n.id === "root") {
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => setSelectedId(n.id)}
                            style={{
                              left: `${(p.x / 1020) * 100}%`,
                              top: `${(p.y / 615) * 100}%`,
                              width: `${(p.w / 1020) * 100}%`,
                              height: `${(p.h / 615) * 100}%`,
                              borderColor: isSel ? r.accent : undefined,
                            }}
                            className="absolute z-20 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center gap-1.5 overflow-hidden rounded-[20px] border bg-[var(--bg-elevated)] shadow-sm transition-transform hover:scale-[1.03]"
                          >
                            <AgentSilkRibbon idSuffix="dhub-root" ribbon={r} subtle />
                            <div className="relative z-[1]">
                              <div className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-[#2563eb] text-[15px] font-bold text-white">林</div>
                              <span className="absolute -bottom-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 border-[var(--bg-canvas)] bg-[var(--bg-surface)]">
                                <AgentIcon brand={n.brand} size={10} />
                              </span>
                            </div>
                            <span className="relative z-[1] text-[11px] font-bold">{n.label}</span>
                          </button>
                        );
                      }
                      const sub = isActive ? (n.live ?? "执行中") : `${n.owner} · ${BRAND_LABELS[n.brand]}`;
                      const inner = (
                        <button
                          type="button"
                          onClick={() => setSelectedId(n.id)}
                          className={cn(
                            "relative z-[1] flex h-full w-full items-center justify-between gap-2 overflow-hidden bg-[var(--bg-elevated)] px-2.5 text-left transition-colors",
                            isActive ? "rounded-[13.5px]" : "rounded-[14px] border",
                            isSel && !isActive && "shadow-[0_0_0_2px_var(--accent-soft)]",
                          )}
                          style={!isActive ? { borderColor: isSel ? r.accent : isDone ? "color-mix(in srgb, #10b981 42%, var(--line))" : undefined } : undefined}
                        >
                          <AgentSilkRibbon idSuffix={`drow-${n.id}`} ribbon={r} subtle />
                          <div className="relative z-[1] flex items-center gap-2 min-w-0">
                            <span className="shrink-0"><AgentIcon brand={n.brand} size={16} /></span>
                            <div className="min-w-0 leading-tight">
                              <div className="truncate text-[11px] font-bold">{n.label}</div>
                              <div className="truncate text-[9px] text-[var(--ink-muted)]">{sub}</div>
                            </div>
                          </div>
                          <span
                            className={cn("relative z-[1] h-2 w-2 shrink-0 rounded-full", isActive && "ax-pulse-dot")}
                            style={{ backgroundColor: isDone ? "#10b981" : r.accent }}
                          />
                        </button>
                      );
                      return (
                        <div
                          key={n.id}
                          style={{
                            left: `${(p.x / 1020) * 100}%`,
                            top: `${(p.y / 615) * 100}%`,
                            width: `${(p.w / 1020) * 100}%`,
                            height: `${(p.h / 615) * 100}%`,
                          }}
                          className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                        >
                          <div
                            style={
                              isActive
                                ? {
                                    ["--node-r1" as string]: r.from,
                                    ["--node-r2" as string]: r.to,
                                  }
                                : undefined
                            }
                            className={cn("h-full w-full", isActive && "ax-node-running-ring")}
                          >
                            {inner}
                          </div>
                        </div>
                      );
                    })}
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {/* 右栏：跟随点击动态切换的丝带详情卡 */}
      <aside className="flex flex-col border-t lg:border-t-0 lg:border-l bg-[var(--bg-surface)]/75 p-4 gap-3.5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="relative overflow-hidden rounded-[18px] border bg-[var(--bg-elevated)] p-4 space-y-3 shadow-xs"
          >
            <div className="absolute inset-x-0 top-0 h-[3px]" style={{ background: `linear-gradient(90deg, ${selRibbon.from}, ${selRibbon.to})` }} />
            <AgentSilkRibbon idSuffix={`sel-orb-${selected.id}`} ribbon={selRibbon} subtle />
            <div className="relative z-[1] flex items-center gap-3">
              <AvatarOrb initial={selected.initial} hue={selected.hue} brand={selected.brand} size={42} />
              <div className="min-w-0">
                <div className="truncate text-[14px] font-bold">{selected.owner} · {selected.label}</div>
                <div className="font-mono text-[10.5px] text-[var(--ink-muted)]">{selected.handle}</div>
              </div>
            </div>

            {selected.isSelf ? (
              <button
                type="button"
                onClick={() => cycleNodeModel(selected.id)}
                className="relative z-[1] flex w-full items-center justify-between rounded-[10px] border bg-[var(--bg-surface)]/92 px-3 py-2 text-[11.5px] transition-colors hover:border-[var(--accent)]"
              >
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <AgentIcon brand={selected.brand} size={14} />
                  {BRAND_LABELS[selected.brand]}
                </span>
                <span className="text-[10.5px] font-semibold text-[var(--accent-ink)]">本人可切换 ⌄</span>
              </button>
            ) : (
              <div className="relative z-[1] flex items-center justify-between rounded-[10px] border bg-[var(--bg-subtle)]/75 px-3 py-2 text-[11.5px]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <AgentIcon brand={selected.brand} size={14} />
                  {BRAND_LABELS[selected.brand]}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--ink-muted)]">
                  <Lock className="h-3 w-3" /> 他人只读
                </span>
              </div>
            )}

            <div className="relative z-[1] space-y-1">
              <div className="flex justify-between text-[10.5px] text-[var(--ink-muted)] tabular-nums">
                <span>节点进度</span>
                <span className="font-semibold text-[var(--ink)]">{selected.progress}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[var(--line)]">
                <div className="h-full rounded-full transition-all duration-300" style={{ width: `${selected.progress}%`, backgroundColor: selRibbon.accent }} />
              </div>
            </div>

            <div className="relative z-[1] space-y-1.5 text-[11px]">
              {selected.steps.map((s) => (
                <div key={s.t} className="flex items-center gap-2">
                  <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", s.done ? "bg-[var(--signal)]" : "ax-pulse-dot")} style={!s.done ? { backgroundColor: selRibbon.accent } : undefined} />
                  <span className={s.done ? "text-[var(--ink-muted)] line-through" : "font-medium"}>{s.t}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="mt-auto rounded-[13px] border bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[11px]">
          <div className="flex items-center justify-between text-[var(--ink-muted)] pb-1">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)]">
              <MessageSquare className="h-3.5 w-3.5 text-[var(--accent)]" />
              节点最新动态
            </span>
            <span className="font-mono text-[10px]">实时</span>
          </div>
          <div className="text-[var(--ink-2)] leading-relaxed">{selected.msg}</div>
        </div>
      </aside>
    </div>
  );
}

/* =========================================================================
 * 03 / 知识与外链 —— 可点文档树、可点击滚动高亮目录、可启停免登录外链、可展 AI 差异
 * ========================================================================= */
interface KbDocDemo {
  id: string;
  title: string;
  badge: string;
  meta: string;
  links: string;
  codeFile: string;
  code: string;
  sections: Array<{ id: string; h: string; p: string }>;
  aiOld: string;
  aiNew: string;
  shareUrl: string;
}

const KB_DOCS: KbDocDemo[] = [
  {
    id: "d1",
    title: "发版手册 v24 · 临时外链与回滚策略",
    badge: "v24 · 自动沉淀",
    meta: "14 分钟前由《双内核联调室》写入",
    links: "32 个双链引用",
    codeFile: "preview_policy.yaml",
    code: `default_ttl: 72h        # 超过上限自动拦截\nmax_ttl:     720h       # 最长 30 天，支持即时吊销\nisolate:     [comments, drafts, member_tree]`,
    sections: [
      { id: "k1", h: "一、本次核心更新", p: "每次协作室达成决策后，结论、差异摘要与校验命令自动固化为只读快照。对外分享链接默认 72 小时自动失效，访问者无需注册即可阅读正文。" },
      { id: "k2", h: "二、自动沉淀与发布链路", p: "讨论拍板后直接存为版本快照，顺手校对旧规范冲突，需要对外分享时再生成只读链接。" },
      { id: "k3", h: "三、外链策略配置示例", p: "内部批注、草稿和组织目录只在团队内可见，任何外链都可以随时停用。" },
      { id: "k4", h: "四、旧规范 AI 修订清单", p: "检测到关联文档《临时分享规范》仍保留旧上限「7 天」，已附内联差异供一键同步。" },
    ],
    aiOld: "默认临时外链上限：7 天（需人工通知吊销）",
    aiNew: "默认临时外链有效期：72 小时（最长 720 小时，支持秒级一键停用）",
    shareUrl: "https://axiqra.team/preview/s9k-v24",
  },
  {
    id: "d2",
    title: "双内核边界契约 v12",
    badge: "v12 · 核心规范",
    meta: "2 小时前由陈明轩更新",
    links: "48 个双链引用",
    codeFile: "kernel_contract.json",
    code: `{\n  "agent_kernel": "desktop-first · CLI / ACP",\n  "kb_kernel":    "web-first · ACL / SM2-SM4",\n  "sync_mode":    "append-only snapshot"\n}`,
    sections: [
      { id: "k1", h: "一、同仓双内核分工", p: "多智能体编排内核聚焦桌面端高并发执行、工作树隔离与实时 Diff；知识库内核聚焦 Web 端权限治理、版本追溯与外链共享。" },
      { id: "k2", h: "二、只增不覆盖的数据契约", p: "每次智能体回传均生成新快照记录，支持随时回退到任意历史版本。" },
      { id: "k3", h: "三、他人节点只读保护", p: "每个人只改自己接入的模型，别人的节点只显示图标和名称。" },
      { id: "k4", h: "四、审计与故障回环", p: "关键事件全部落入 10,000 条级可检索中文审计时间线，拒绝越权操作。" },
    ],
    aiOld: "编排与文档共用同一可变草稿对象",
    aiNew: "双内核独立演进，通过版本化只读快照双向联动",
    shareUrl: "https://axiqra.team/preview/b2k-v12",
  },
  {
    id: "d3",
    title: "临时分享规范（待同步）",
    badge: "v8 · 含 AI 建议",
    meta: "检测到 1 处规则过期",
    links: "19 个双链引用",
    codeFile: "acl_rules.toml",
    code: `[external_share]\nrequire_login = false\nstrip_internal_notes = true\nmax_days = 30`,
    sections: [
      { id: "k1", h: "一、免登录访问范围", p: "仅展示审核通过的正文与只读图表，不暴露内部评论、操作记录与组织架构。" },
      { id: "k2", h: "二、过期与吊销机制", p: "链接过期或管理员点击「立即停用」后，CDN 缓存同步失效。" },
      { id: "k3", h: "三、水印与访问计数", p: "每次访问记录匿名计数与时间戳，供运营与安全复核。" },
      { id: "k4", h: "四、历史版本比对", p: "点击下方「对比差异」可核验 AI 建议修订前后内容。" },
    ],
    aiOld: "外链默认有效期沿用历史设置「7 天」",
    aiNew: "外链默认有效期统一收紧为「72 小时」",
    shareUrl: "https://axiqra.team/preview/sh8-tmp",
  },
];

const MIGRATION_STATS: Record<string, string> = {
  "Obsidian 双链": "导入 342 篇笔记，自动修复 19 处断链并保留双链关系",
  Notion: "导入 128 个页面与表格视图，转存为本地 Markdown",
  Markdown: "支持文件夹批量拖入 · 自动解析目录大纲与代码块语法",
};

export function KbScene() {
  const [docId, setDocId] = useState("d1");
  const [activeSec, setActiveSec] = useState("k1");
  const [showAiDiff, setShowAiDiff] = useState(false);
  const [linkActive, setLinkActive] = useState(true);
  const [migSrc, setMigSrc] = useState("Obsidian 双链");

  const doc = KB_DOCS.find((d) => d.id === docId) ?? KB_DOCS[0];
  const secIdx = Math.max(0, doc.sections.findIndex((s) => s.id === activeSec));
  const progressPct = Math.round(((secIdx + 1) / doc.sections.length) * 100);

  const jumpToSec = (id: string) => {
    setActiveSec(id);
  };

  return (
    <div className="grid w-full grid-cols-1 overflow-hidden rounded-[22px] border bg-[var(--bg-canvas)]/40 shadow-[var(--shadow-float)] lg:grid-cols-[216px_minmax(0,1fr)_248px]">
      {/* 左栏：清爽知识树 + 迁移来源（去掉多余括号说教文案） */}
      <aside className="flex flex-col border-b lg:border-b-0 lg:border-r bg-[var(--bg-surface)]/70 p-4 gap-4">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[13.5px] font-bold">知识库</span>
            <span className="font-mono text-[10.5px] text-[var(--ink-muted)] tabular-nums">10,200 篇</span>
          </div>
          <div className="mt-2.5 space-y-1.5 border-t pt-2.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-[var(--ink-2)]">知识健康度</span>
              <span className="font-mono font-bold text-[var(--signal-ink)] tabular-nums">94%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--line)]">
              <div className="h-full w-[94%] rounded-full bg-gradient-to-r from-[#0d9488] to-[#10b981]" />
            </div>
          </div>
        </div>

        <div className="space-y-1 text-[12px]">
          <div className="flex items-center gap-1.5 px-2 py-1 font-semibold text-[var(--ink-2)]">
            <FolderOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
            产品与架构
          </div>
          <div className="ml-2.5 space-y-0.5 border-l pl-2">
            {KB_DOCS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setDocId(item.id);
                  setActiveSec("k1");
                  setShowAiDiff(false);
                }}
                className={cn(
                  "block w-full truncate rounded-lg px-2.5 py-1.5 text-left transition-colors",
                  doc.id === item.id
                    ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent-ink)]"
                    : "text-[var(--ink-2)] hover:bg-[var(--bg-subtle)]",
                )}
              >
                {item.title.split(" · ")[0]}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 px-2 py-1 text-[var(--ink-muted)]">
            <FolderGit2 className="h-3.5 w-3.5" /> 研发与运维
            <span className="ml-auto font-mono text-[10px] tabular-nums">3,410</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-1 text-[var(--ink-muted)]">
            <ShieldCheck className="h-3.5 w-3.5" /> 安全与合规
            <span className="ml-auto font-mono text-[10px] tabular-nums">1,820</span>
          </div>
        </div>

        <div className="mt-auto space-y-2 border-t pt-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold">
            <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
            导入与迁移
          </div>
          <div className="flex flex-wrap gap-1">
            {Object.keys(MIGRATION_STATS).map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setMigSrc(src)}
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[10px] font-medium transition-colors",
                  migSrc === src ? "bg-[var(--ink)] text-[var(--bg-canvas)]" : "bg-[var(--bg-subtle)] text-[var(--ink-2)]",
                )}
              >
                {src}
              </button>
            ))}
          </div>
          <div className="text-[10.5px] leading-relaxed text-[var(--ink-muted)]">{MIGRATION_STATS[migSrc]}</div>
        </div>
      </aside>

      {/* 中栏：零嵌套滚动条、零截断的杂志级宽幅排版 */}
      <article className="relative flex flex-col bg-[var(--bg-elevated)]/45">
        <div className="h-[3px] shrink-0" style={{ background: `linear-gradient(90deg, ${MODEL_RIBBONS.gemini.from}, ${MODEL_RIBBONS.gemini.mid}, ${MODEL_RIBBONS.openai.from})` }} />
        <div className="flex flex-1 flex-col justify-between gap-5 px-6 py-5 sm:px-9">
          {/* 顶部元数据 + 标题 */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2.5">
                <span className="rounded-full bg-[var(--signal-soft)] px-2.5 py-0.5 font-semibold text-[var(--signal-ink)]">{doc.badge}</span>
                <span className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
                  <History className="h-3 w-3" /> {doc.meta}
                </span>
              </div>
              <span className="font-mono text-[10.5px] text-[var(--ink-muted)]">{doc.links}</span>
            </div>
            <h3 className="text-[24px] sm:text-[26px] font-extrabold tracking-[-0.03em]">{doc.title}</h3>
          </div>

          {/* 撑满全宽的自动沉淀与发布链路（不再孤立缩在中间！） */}
          <div className="rounded-[14px] border bg-[var(--bg-surface)]/75 px-4 py-3">
            <svg viewBox="0 0 880 68" className="h-[62px] w-full" preserveAspectRatio="xMidYMid meet">
              <defs>
                <linearGradient id="lp-kb-arr" gradientUnits="userSpaceOnUse" x1="0" y1="34" x2="880" y2="34">
                  <stop offset="0%" stopColor="#d96b43" />
                  <stop offset="35%" stopColor="#4f6ef7" />
                  <stop offset="70%" stopColor="#7c3aed" />
                  <stop offset="100%" stopColor="#0d9488" />
                </linearGradient>
              </defs>
              {[
                { x: 4, t: "01 协作室讨论", s: "决策拍板 · 代码 Diff", c: "#d96b43" },
                { x: 234, t: "02 自动沉淀快照", s: "只增不覆盖版本历史", c: "#4f6ef7" },
                { x: 464, t: "03 AI 修订建议", s: "自动检索旧规范冲突", c: "#7c3aed" },
                { x: 694, t: "04 72h 只读外链", s: "隔离批注 · 秒级吊销", c: "#0d9488" },
              ].map((b, i) => (
                <g key={b.t}>
                  {i < 3 && (
                    <>
                      <line x1={b.x + 182} y1="34" x2={b.x + 224} y2="34" stroke="url(#lp-kb-arr)" strokeWidth="2" />
                      <polygon points={`${b.x + 226},34 ${b.x + 217},29 ${b.x + 217},39`} fill={b.c} />
                    </>
                  )}
                  <rect x={b.x} y="8" width="182" height="52" rx="12" fill="var(--bg-elevated)" stroke={b.c} strokeOpacity="0.48" strokeWidth="1.4" />
                  <text x={b.x + 91} y="30" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="700">{b.t}</text>
                  <text x={b.x + 91} y="47" textAnchor="middle" fill="var(--ink-muted)" fontSize="10">{b.s}</text>
                </g>
              ))}
            </svg>
          </div>

          {/* 2×2 无框细线杂志栅格（四节内容全部一目了然，彻底告别内嵌滚动条！） */}
          <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {doc.sections.map((s, idx) => {
              const isAct = activeSec === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSec(s.id)}
                  data-sec={s.id}
                  className={cn(
                    "group border-t pt-3 text-left transition-colors",
                    isAct ? "border-[var(--accent)]" : "border-[var(--line)] hover:border-[var(--line-strong)]",
                  )}
                >
                  <div className="flex items-baseline gap-2">
                    <span className={cn("font-mono text-[10.5px] font-bold tabular-nums", isAct ? "text-[var(--accent-ink)]" : "text-[var(--ink-muted)]")}>
                      0{idx + 1}
                    </span>
                    <h4 className={cn("text-[13.5px] font-bold", isAct ? "text-[var(--ink)]" : "text-[var(--ink)]/90")}>
                      {s.h.replace(/^[一二三四]、/, "")}
                    </h4>
                  </div>
                  <p className="mt-1.5 text-[12px] leading-[1.68] text-[var(--ink-2)]">{s.p}</p>
                </button>
              );
            })}
          </div>

          {/* 底部双栏并排：完整配置代码块 + 可展开 AI 修订建议（零截断！） */}
          <div className="grid gap-3 lg:grid-cols-[1.08fr_0.92fr]">
            <div className="overflow-hidden rounded-[12px] border bg-[var(--bg-code)]">
              <div className="flex items-center justify-between border-b bg-[var(--bg-subtle)]/70 px-3.5 py-1.5 font-mono text-[10.5px] font-semibold text-[var(--ink-2)]">
                <span>{doc.codeFile}</span>
                <span className="text-[9.5px] font-normal text-[var(--ink-muted)]">已同步校验</span>
              </div>
              <pre className="p-3.5 font-mono text-[11px] leading-[1.62] text-[var(--ink)]">{doc.code}</pre>
            </div>

            <div className="flex flex-col justify-between rounded-[12px] border border-[#4f6ef7]/35 bg-[#4f6ef7]/8 p-3.5 gap-2.5">
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Sparkles className="h-3.5 w-3.5 text-[#4f6ef7]" />
                  AI 修订建议
                </span>
                <button
                  type="button"
                  onClick={() => setShowAiDiff((v) => !v)}
                  className="rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 text-[10.5px] font-semibold shadow-xs"
                >
                  {showAiDiff ? "收起差异" : "展开差异"}
                </button>
              </div>
              {showAiDiff ? (
                <div className="space-y-1 rounded-[9px] bg-[var(--bg-code)] p-2.5 font-mono text-[10.5px] leading-[1.55]">
                  <div className="text-[var(--diff-del-ink)]">- {doc.aiOld}</div>
                  <div className="text-[var(--diff-add-ink)]">+ {doc.aiNew}</div>
                </div>
              ) : (
                <div className="text-[11.5px] leading-relaxed text-[var(--ink-2)]">
                  检测到关联旧文仍标注过期时效，点击「展开差异」核验自动同步内容。
                </div>
              )}
            </div>
          </div>
        </div>
      </article>

      {/* 右栏：极简无框目录 + 免登录外链卡 */}
      <aside className="flex flex-col border-t lg:border-t-0 lg:border-l bg-[var(--bg-surface)]/70 p-4 gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <ListTree className="h-3.5 w-3.5" />
              目录大纲
            </span>
            <span className="font-mono tabular-nums">{progressPct}%</span>
          </div>
          <div className="h-[2px] overflow-hidden rounded-full bg-[var(--line)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#d96b43] via-[#4f6ef7] to-[#0d9488] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="space-y-0.5 text-[12px]">
            {doc.sections.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => jumpToSec(s.id)}
                className={cn(
                  "block w-full rounded-lg border-l-2 px-2.5 py-1.5 text-left transition-colors",
                  activeSec === s.id
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]/70 font-semibold text-[var(--accent-ink)]"
                    : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]",
                )}
              >
                {s.h}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-auto rounded-[15px] border bg-[var(--bg-elevated)] p-4 space-y-2.5 shadow-xs">
          <div className="flex items-center justify-between text-[11px]">
            <span className={cn("inline-flex items-center gap-1 font-bold", linkActive ? "text-[var(--signal-ink)]" : "text-[#be123c]")}>
              <ShieldCheck className="h-3.5 w-3.5" />
              {linkActive ? "免登录只读预览" : "外链已停用"}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
              <Clock className="h-3 w-3" />
              {linkActive ? "71h 42m" : "已吊销"}
            </span>
          </div>
          <div className={cn("rounded-[9px] bg-[var(--bg-subtle)] px-2.5 py-1.5 font-mono text-[10.5px]", !linkActive && "line-through opacity-55")}>
            {doc.shareUrl.replace("https://", "")}
          </div>
          <div className="space-y-1 text-[10.5px] text-[var(--ink-2)]">
            <div className="flex items-center gap-1.5"><Check className="h-3 w-3 text-[var(--signal)]" /> 内部批注与草稿已剥离</div>
            <div className="flex items-center gap-1.5"><Check className="h-3 w-3 text-[var(--signal)]" /> 访问 28 次 · 零登录门槛</div>
          </div>
          <button
            type="button"
            onClick={() => setLinkActive((v) => !v)}
            className={cn(
              "w-full rounded-full py-1.5 text-[11px] font-semibold transition-colors",
              linkActive
                ? "border border-[#be123c]/35 text-[#be123c] hover:bg-[#be123c]/8"
                : "bg-[var(--accent)] text-[var(--ink-on-accent)]",
            )}
          >
            {linkActive ? "立即停用外链" : "重新签发 72h 链接"}
          </button>
        </div>
      </aside>
    </div>
  );
}

/* =========================================================================
 * 04 / 组织与安全 —— 可点部门筛选、可点节点切曲线、可解锁 SM2/SM4 保险库、可筛中文审计
 * ========================================================================= */
const DEPTS = [
  { name: "基础架构", count: "3,120", pct: 30, color: "#2563eb" },
  { name: "知识引擎", count: "2,480", pct: 24, color: "#0d9488" },
  { name: "安全合规", count: "1,920", pct: 18, color: "#7c3aed" },
  { name: "产品设计", count: "1,640", pct: 16, color: "#d96b43" },
  { name: "运营交付", count: "1,340", pct: 12, color: "#64748b" },
];

const MEMBERS = [
  { name: "林知遥", dept: "基础架构", init: "林", hue: "#2563eb", count: "3 个智能体", role: "架构负责人", brand: "claude" as const, locked: false },
  { name: "陈明轩", dept: "知识引擎", init: "陈", hue: "#059669", count: "2 个智能体", role: "知识引擎", brand: "gemini" as const, locked: true },
  { name: "苏清禾", dept: "安全合规", init: "苏", hue: "#7c3aed", count: "4 个智能体", role: "安全评审", brand: "deepseek" as const, locked: true },
  { name: "周致远", dept: "基础架构", init: "周", hue: "#b45309", count: "2 个智能体", role: "中继运维", brand: "openai" as const, locked: true },
];

const RELAYS = [
  { id: "relay-0001", lat: "18ms", rate: "29.3k/s", safe: "安全模式已启用", spark: "M0,18 L18,14 L36,16 L54,8 L72,11 L90,5 L108,9 L126,6", area: "M0,76 C45,68 72,42 120,46 C168,50 198,24 248,28 C298,32 332,12 420,16" },
  { id: "relay-0002", lat: "21ms", rate: "24.8k/s", safe: "双向校验正常", spark: "M0,14 L18,17 L36,10 L54,13 L72,6 L90,9 L108,7 L126,8", area: "M0,62 C52,58 92,34 148,40 C205,46 250,18 310,32 C356,42 388,22 420,24" },
  { id: "relay-0003", lat: "16ms", rate: "31.1k/s", safe: "零丢包运行", spark: "M0,16 L18,11 L36,13 L54,10 L72,7 L90,4 L108,6 L126,4", area: "M0,70 C60,52 108,28 168,24 C228,20 278,34 338,14 C378,8 400,12 420,10" },
];

interface AuditRow {
  tag: "编排" | "外链" | "权限" | "加密";
  color: string;
  actor: string;
  desc: string;
  t: string;
}

const BASE_AUDITS: AuditRow[] = [
  { tag: "编排", color: "#d96b43", actor: "林知遥", desc: "采纳 preview/banner.tsx Diff 并自动沉淀《发版手册 v24》", t: "14:19:08" },
  { tag: "外链", color: "#0d9488", actor: "苏清禾", desc: "签发 72h 只读外链 s9k-v24（自动剥离内部批注）", t: "14:16:41" },
  { tag: "权限", color: "#7c3aed", actor: "系统策略", desc: "拦截跨成员模型改写请求（目标：@chen-kb）", t: "14:12:03" },
  { tag: "加密", color: "#2563eb", actor: "陈明轩", desc: "SM2/SM4 限时内存解锁到期，自动重新锁定密钥", t: "13:55:27" },
];

export function OrgSecurityScene() {
  const [deptFilter, setDeptFilter] = useState<string>("全部");
  const [relayIdx, setRelayIdx] = useState(0);
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [auditFilter, setAuditFilter] = useState<"全部" | "编排" | "外链" | "权限" | "加密">("全部");
  const [audits, setAudits] = useState<AuditRow[]>(BASE_AUDITS);

  const activeRelay = RELAYS[relayIdx];
  const filteredMembers = deptFilter === "全部" ? MEMBERS : MEMBERS.filter((m) => m.dept === deptFilter);
  const filteredAudits = auditFilter === "全部" ? audits : audits.filter((a) => a.tag === auditFilter);

  const toggleVault = () => {
    const next = !vaultUnlocked;
    setVaultUnlocked(next);
    setAudits((prev) => [
      {
        tag: "加密",
        color: "#2563eb",
        actor: "林知遥",
        desc: next ? "手动触发 SM2/SM4 限时内存解锁（15 分钟后自动复锁）" : "主动重新锁定 SM2/SM4 加密保险库，密钥已擦除",
        t: "刚刚",
      },
      ...prev.slice(0, 4),
    ]);
  };

  return (
    <div className="grid w-full grid-cols-1 gap-4 overflow-hidden rounded-[22px] border bg-[var(--bg-canvas)]/40 p-4 shadow-[var(--shadow-float)] sm:p-5 lg:grid-cols-[0.86fr_1.14fr]">
      {/* 左列：部门占比 + 21,000 节点实时曲线 */}
      <div className="flex flex-col gap-4">
        <div className="rounded-[18px] border bg-[var(--bg-surface)] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold">部门人数占比</span>
            <button
              type="button"
              onClick={() => setDeptFilter("全部")}
              className="font-mono text-[11px] font-bold text-[var(--accent-ink)] hover:underline tabular-nums"
            >
              {deptFilter === "全部" ? "10,500 成员" : "重置全部"}
            </button>
          </div>
          <div className="space-y-1.5">
            {DEPTS.map((d) => {
              const active = deptFilter === d.name;
              return (
                <button
                  key={d.name}
                  type="button"
                  onClick={() => setDeptFilter(active ? "全部" : d.name)}
                  className={cn(
                    "grid w-full grid-cols-[68px_1fr_48px] items-center gap-2 rounded-lg px-2 py-1 text-left text-[11.5px] transition-colors",
                    active ? "bg-[var(--accent-soft)] font-semibold" : "hover:bg-[var(--bg-subtle)]/70",
                  )}
                >
                  <span className="text-[var(--ink-2)]">{d.name}</span>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div className="h-full rounded-full" style={{ width: `${d.pct * 3}%`, backgroundColor: d.color }} />
                  </div>
                  <span className="text-right font-mono text-[10.5px] text-[var(--ink-muted)] tabular-nums">{d.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 rounded-[18px] border bg-[var(--bg-surface)] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold">21,000 中继节点实时心跳</span>
            <span className="rounded-full bg-[var(--signal-soft)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--signal-ink)] tabular-nums">
              {activeRelay.id} · {activeRelay.lat}
            </span>
          </div>

          <svg viewBox="0 0 420 96" className="w-full h-[106px] rounded-[12px] border bg-[var(--bg-elevated)]/80 p-1">
            <defs>
              <linearGradient id="lp-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0d9488" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#0d9488" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={`${activeRelay.area} L420,96 L0,96 Z`} fill="url(#lp-area)" />
            <path d={activeRelay.area} fill="none" stroke="#0d9488" strokeWidth="2.4" />
            <text x="12" y="20" fill="var(--ink-muted)" fontSize="10.5" fontWeight="600">
              {activeRelay.id} 实时吞吐 · 峰值 {activeRelay.rate}
            </text>
          </svg>

          <div className="grid grid-cols-3 gap-2">
            {RELAYS.map((r, i) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRelayIdx(i)}
                className={cn(
                  "rounded-[12px] border p-2.5 text-left space-y-1 transition-all",
                  relayIdx === i
                    ? "border-[#0d9488] bg-[#0d9488]/10 shadow-xs"
                    : "bg-[var(--bg-elevated)] hover:border-[var(--line-strong)]",
                )}
              >
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="font-mono font-bold truncate">{r.id}</span>
                  <span className="text-[var(--signal-ink)] tabular-nums">{r.lat}</span>
                </div>
                <svg viewBox="0 0 126 22" className="w-full h-[20px]">
                  <path d={r.spark} fill="none" stroke="#0d9488" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
                <div className="truncate text-[9.5px] text-[var(--ink-muted)]">{r.safe}</div>
              </button>
            ))}
          </div>

          <div className="mt-auto flex items-center justify-between gap-3 rounded-[10px] bg-[var(--bg-subtle)]/75 px-3 py-2 text-[11px]">
            <span className="font-semibold">42 项可控工具矩阵</span>
            <div className="flex items-end gap-1 h-4">
              {[45, 78, 92, 62, 85, 40, 70, 96, 55, 82, 66, 90].map((h, i) => (
                <span key={i} className="w-1.5 rounded-sm bg-[var(--accent)]/80" style={{ height: `${h}%` }} />
              ))}
            </div>
            <span className="font-mono text-[10px] text-[var(--ink-muted)]">DLQ 0</span>
          </div>
        </div>
      </div>

      {/* 右列：丝带成员 Bento + SM2/SM4 可解锁保险库 + 可筛选中文审计 */}
      <div className="flex flex-col gap-4">
        <div className="rounded-[18px] border bg-[var(--bg-surface)] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold">丝带成员名录（{deptFilter}）</span>
            <span className="text-[10.5px] text-[var(--ink-muted)]">一人可挂多台智能体 · 他人模型只读</span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {filteredMembers.map((m) => (
              <div key={m.name} className="relative overflow-hidden rounded-[13px] border bg-[var(--bg-elevated)] p-3 space-y-2">
                <div className="absolute inset-x-0 top-0 h-[2.5px]" style={{ background: `linear-gradient(90deg, ${MODEL_RIBBONS[m.brand].from}, ${MODEL_RIBBONS[m.brand].to})` }} />
                <div className="flex items-center gap-2.5 pt-0.5">
                  <AvatarOrb initial={m.init} hue={m.hue} brand={m.brand} size={34} />
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-bold">{m.name}</div>
                    <div className="truncate text-[10.5px] text-[var(--ink-muted)]">{m.dept} · {m.role}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t pt-1.5 text-[10.5px]">
                  <span className="font-semibold">{m.count}</span>
                  <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px]", m.locked ? "bg-[var(--bg-subtle)] text-[var(--ink-muted)]" : "bg-[var(--accent-soft)] text-[var(--accent-ink)] font-semibold")}>
                    {m.locked && <Lock className="h-2.5 w-2.5" />}
                    {BRAND_LABELS[m.brand]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[18px] border p-4 space-y-2.5" data-trust-zone>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-bold">
              {vaultUnlocked ? <Unlock className="h-4 w-4 text-[#d96b43]" /> : <Lock className="h-4 w-4 text-[var(--signal)]" />}
              SM2 / SM4 加密保险库
            </span>
            <button
              type="button"
              onClick={toggleVault}
              className={cn(
                "rounded-full px-3 py-1 text-[10.5px] font-semibold transition-colors",
                vaultUnlocked
                  ? "bg-[#d96b43]/15 text-[#d96b43]"
                  : "bg-[var(--signal-soft)] text-[var(--signal-ink)]",
              )}
            >
              {vaultUnlocked ? "已解锁 · 点击上锁" : "已上锁 · 限时解锁"}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 text-[10.5px]">
            {[
              { k: "密钥驻留", v: vaultUnlocked ? "内存中（14:58）" : "仅限内存不落盘" },
              { k: "会话策略", v: "到期自动擦除" },
              { k: "跨人权限", v: "他人节点硬拒绝" },
            ].map((item) => (
              <div key={item.k} className="rounded-[10px] border bg-[var(--bg-elevated)] px-2.5 py-2">
                <div className="text-[9.5px] text-[var(--ink-muted)]">{item.k}</div>
                <div className="font-semibold text-[var(--ink)]">{item.v}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 rounded-[18px] border bg-[var(--bg-surface)] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-bold">中文审计留痕（10,000 条）</span>
            <div className="flex gap-1">
              {(["全部", "编排", "外链", "权限", "加密"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAuditFilter(t)}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                    auditFilter === t ? "bg-[var(--ink)] text-[var(--bg-canvas)]" : "bg-[var(--bg-subtle)] text-[var(--ink-muted)]",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            {filteredAudits.map((a, idx) => (
              <div key={`${a.t}-${idx}`} className="flex items-start gap-2.5 rounded-[11px] border bg-[var(--bg-elevated)] px-3 py-2 text-[11.5px]">
                <span className="mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-bold text-white" style={{ backgroundColor: a.color }}>
                  {a.tag}
                </span>
                <div className="min-w-0 flex-1">
                  <span className="font-semibold">{a.actor}：</span>
                  <span className="text-[var(--ink-2)]">{a.desc}</span>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">{a.t}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * 05 / 主题与画质 —— 无外框铺满，7 套圆形扩散切换 + 显卡硬件实测分档 + 三档预览
 * ========================================================================= */
export function ThemeFxScene({
  preset,
  fxTier,
  effectiveFxTier,
  gpuInfo,
  onSelectPreset,
  onSelectFxTier,
}: {
  preset: ThemePresetId;
  fxTier: FxTierPreference;
  effectiveFxTier: FxTier;
  gpuInfo: GpuInfo;
  onSelectPreset: (id: ThemePresetId, pos: { x: number; y: number }) => void;
  onSelectFxTier: (t: FxTierPreference, pos: { x: number; y: number }) => void;
}) {
  const isQuantum = preset === "aurora-quantum";
  return (
    <div className="grid w-full grid-cols-1 gap-4 overflow-hidden rounded-[22px] border bg-[var(--bg-canvas)]/35 p-4 shadow-[var(--shadow-float)] sm:p-5 lg:grid-cols-[1.06fr_0.94fr]">
      <div className="flex flex-col justify-between gap-4 rounded-[18px] border bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[15px] font-extrabold">7 套高定预设 · 圆形扩散切换</div>
            <div className="text-[12px] text-[var(--ink-muted)]">点击任一主题，从指针位置圆形展开</div>
          </div>
          <button
            type="button"
            onClick={(e) => onSelectPreset("aurora-quantum", { x: e.clientX, y: e.clientY })}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-semibold transition-transform hover:-translate-y-0.5",
              isQuantum
                ? "bg-gradient-to-r from-[#38bdf8] via-[#a855f7] to-[#f43f5e] text-white"
                : "border border-[#a855f7]/45 bg-gradient-to-r from-[#38bdf8]/12 to-[#a855f7]/12 text-[var(--ink)]",
            )}
          >
            <Zap className="h-3.5 w-3.5" />
            {isQuantum ? "极光量子运行中" : "体验极光量子"}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {THEME_PRESETS.map((p) => {
            const active = preset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={(e) => onSelectPreset(p.id, { x: e.clientX, y: e.clientY })}
                className={cn(
                  "flex flex-col gap-2 rounded-[14px] border p-3 text-left transition-all",
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-xs"
                    : "bg-[var(--bg-elevated)] hover:border-[var(--line-strong)]",
                )}
              >
                <div
                  className="h-12 w-full rounded-[9px] border border-black/10 p-1.5 flex flex-col justify-between"
                  style={{ background: p.swatches[0] }}
                >
                  <div className="flex gap-1">
                    {p.swatches.map((sw, i) => (
                      <span key={i} className="h-2.5 w-2.5 rounded-full border border-white/25" style={{ backgroundColor: sw }} />
                    ))}
                  </div>
                  <div className="flex gap-1">
                    <span className="h-1.5 w-8 rounded-full" style={{ backgroundColor: p.swatches[1] }} />
                    <span className="h-1.5 w-4 rounded-full opacity-75" style={{ backgroundColor: p.swatches[2] }} />
                  </div>
                </div>
                <div className="text-[12px] font-bold leading-tight">{p.name}</div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[11.5px]">
          <span className="inline-flex items-center gap-1.5 text-[var(--ink-2)]">
            <Layers className="h-3.5 w-3.5 text-[var(--accent)]" />
            字体、圆角、毛玻璃与动效倍速全部开放自定义 CSS Token
          </span>
          <span className="font-mono text-[10.5px] text-[var(--ink-muted)]">View Transitions API</span>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-[18px] border bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-4.5 w-4.5 text-[var(--accent)]" />
            <div>
              <div className="text-[14px] font-extrabold">主机硬件自适应画质</div>
              <div className="text-[11px] text-[var(--ink-muted)]">
                {gpuInfo.renderer} · WebGL{gpuInfo.webglVersion || "无"} · {gpuInfo.cores} 核
              </div>
            </div>
          </div>
          <span className="rounded-full bg-[var(--signal-soft)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--signal-ink)]">
            当前：{effectiveFxTier === "ultra" ? "极致档" : effectiveFxTier === "balanced" ? "均衡档" : "省电档"}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {[
            {
              id: "ultra" as const,
              title: "极致档",
              sub: "独显 / Apple Silicon",
              desc: "WebGL2 FBM 极光 + 星场 + 鼠标波纹",
              bg: "radial-gradient(circle at 22% 28%, rgba(56,189,248,0.68), transparent 58%), radial-gradient(circle at 78% 68%, rgba(168,85,247,0.62), transparent 58%), radial-gradient(circle at 55% 15%, rgba(244,63,94,0.45), transparent 55%), #04060f",
            },
            {
              id: "balanced" as const,
              title: "均衡档",
              sub: "核显（当前推荐）",
              desc: "轻量 CSS 星云 + 34 节点低功耗星座",
              bg: "radial-gradient(circle at 30% 35%, rgba(56,189,248,0.42), transparent 62%), radial-gradient(circle at 72% 70%, rgba(168,85,247,0.36), transparent 62%), #060914",
            },
            {
              id: "lite" as const,
              title: "省电档",
              sub: "软件渲染 / 老设备",
              desc: "零 Canvas / 零 RAF 纯静渐变星云",
              bg: "linear-gradient(135deg, #0b1020 0%, #141a32 55%, #090c18 100%)",
            },
          ].map((tier) => {
            const active = effectiveFxTier === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={(e) => onSelectFxTier(tier.id, { x: e.clientX, y: e.clientY })}
                className={cn(
                  "flex flex-col gap-1.5 rounded-[14px] border p-3 text-left transition-all",
                  active ? "border-[var(--accent)] bg-[var(--accent-soft)]/50" : "bg-[var(--bg-elevated)] hover:border-[var(--line-strong)]",
                )}
              >
                <div className="h-24 w-full rounded-[9px] border border-white/15 relative overflow-hidden" style={{ background: tier.bg }}>
                  {tier.id === "balanced" && (
                    <svg viewBox="0 0 120 60" className="absolute inset-0 h-full w-full opacity-75">
                      <line x1="20" y1="20" x2="62" y2="38" stroke="#38bdf8" strokeWidth="0.8" />
                      <line x1="62" y1="38" x2="96" y2="18" stroke="#a855f7" strokeWidth="0.8" />
                      <circle cx="20" cy="20" r="2.2" fill="#38bdf8" />
                      <circle cx="62" cy="38" r="2.2" fill="#fff" />
                      <circle cx="96" cy="18" r="2.2" fill="#a855f7" />
                    </svg>
                  )}
                  <span className="absolute bottom-1.5 left-1.5 rounded bg-black/55 px-1.5 py-0.5 text-[9.5px] font-semibold text-white">
                    {tier.title}
                  </span>
                </div>
                <div className="text-[11px] font-bold">{tier.sub}</div>
                <div className="text-[10px] leading-snug text-[var(--ink-muted)]">{tier.desc}</div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 border-t pt-3 text-[11.5px]">
          <span className="text-[var(--ink-muted)]">手动覆盖画质档位：</span>
          <div className="flex items-center rounded-full bg-[var(--bg-subtle)] p-0.5">
            {(
              [
                { id: "auto", label: "自动" },
                { id: "ultra", label: "极致" },
                { id: "balanced", label: "均衡" },
                { id: "lite", label: "省电" },
              ] as Array<{ id: FxTierPreference; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={(e) => onSelectFxTier(opt.id, { x: e.clientX, y: e.clientY })}
                className={cn(
                  "rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                  fxTier === opt.id
                    ? "bg-[var(--bg-surface)] text-[var(--ink)] shadow-xs"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
