import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { motion } from "motion/react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  BarChart3,
  Copy,
  KeyRound,
  Lock,
  RefreshCw,
  ScrollText,
  Search,
  ShieldCheck,
  Terminal,
  ToggleLeft,
  Wrench,
  Zap,
} from "lucide-react";
import {
  AGENT_INSTANCES,
  CURRENT_USER_ID,
  MCP_TOOLS,
  TOTAL_AUDITS,
  TOTAL_MEMBERS,
  getAuditAt,
  getMemberAt,
  type ModelBrand,
} from "@/data/mockData";
import { AgentIcon, MemberWithAgentsAvatar } from "@/components/AgentAvatar";
import { AgentSilkRibbon, MODEL_RIBBONS } from "@/components/canvas/agentBrandTheme";
import { Switch } from "@/components/ui/Switch";
import { useTheme } from "@/lib/theme";
import { cn, copyToClipboard, formatCount } from "@/lib/utils";

type AdminTab = "metrics" | "nodes" | "security" | "tools" | "ops" | "audit";

const THROUGHPUT_DATA = [
  { hour: "09:00", tasks: 124, latency: 1.8 },
  { hour: "10:00", tasks: 198, latency: 2.1 },
  { hour: "11:00", tasks: 245, latency: 1.9 },
  { hour: "12:00", tasks: 156, latency: 1.6 },
  { hour: "13:00", tasks: 212, latency: 2.0 },
  { hour: "14:00", tasks: 286, latency: 1.7 },
];

const MODEL_USAGE_DATA = [
  { model: "Claude", brand: "claude" as ModelBrand, tokens: 4820, color: MODEL_RIBBONS.claude.accent },
  { model: "Codex", brand: "openai" as ModelBrand, tokens: 3410, color: MODEL_RIBBONS.openai.accent },
  { model: "Gemini", brand: "gemini" as ModelBrand, tokens: 2940, color: MODEL_RIBBONS.gemini.accent },
  { model: "DeepSeek", brand: "deepseek" as ModelBrand, tokens: 2190, color: MODEL_RIBBONS.deepseek.accent },
];

const DEAD_LETTERS = [
  { id: "dlq-1", target: "https://hooks.star.team/release", reason: "502 Bad Gateway · 超时 5s", ago: "6 分钟前", attempts: 3 },
  { id: "dlq-2", target: "https://ci.star.team/kb-sync", reason: "429 Too Many Requests", ago: "24 分钟前", attempts: 2 },
  { id: "dlq-3", target: "https://bot.star.team/gate-notify", reason: "ECONNRESET 连接中断", ago: "1 小时前", attempts: 4 },
];

function MiniSpark({ data, color, className, fill }: { data: number[]; color: string; className?: string; fill?: boolean }) {
  const max = Math.max(...data, 1);
  const pts = data
    .map((v, i) => {
      const x = (i / Math.max(data.length - 1, 1)) * 72;
      const y = 21 - (v / max) * 16;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const areaPts = `0,24 ${pts} 72,24`;
  return (
    <svg viewBox="0 0 72 24" preserveAspectRatio="none" className={cn("h-6 w-[72px] shrink-0", className)} aria-hidden="true">
      {fill && <polygon points={areaPts} fill={color} fillOpacity="0.14" />}
      <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
}

export function AdminPage() {
  const { toast, config } = useTheme();
  const [tab, setTab] = useState<AdminTab>("metrics");
  const [unlockMins, setUnlockMins] = useState(15);
  const [unlocked, setUnlocked] = useState(false);
  const [dlqItems, setDlqItems] = useState(DEAD_LETTERS);
  const nodes = AGENT_INSTANCES;
  const [nodeSearch, setNodeSearch] = useState("");
  const deferredNodeSearch = useDeferredValue(nodeSearch);
  const [nodeFilter, setNodeFilter] = useState<"all" | "healthy" | "idle" | "mine">("all");
  const [selectedNodeIdx, setSelectedNodeIdx] = useState<number>(0);

  const [toolSearch, setToolSearch] = useState("");
  const deferredToolSearch = useDeferredValue(toolSearch);
  const [toolCat, setToolCat] = useState<"all" | "kb" | "orch" | "restricted">("all");
  const [activeToolId, setActiveToolId] = useState(MCP_TOOLS[0].id);

  const [auditTone, setAuditTone] = useState<"all" | "signal" | "accent" | "warn" | "danger">("all");
  const [auditSearch, setAuditSearch] = useState("");
  const deferredAuditSearch = useDeferredValue(auditSearch);
  const [selectedAuditIdx, setSelectedAuditIdx] = useState(0);

  const hoverRef = useRef<number | null>(null);
  const scheduleHover = (cb: () => void) => {
    if (hoverRef.current) window.clearTimeout(hoverRef.current);
    hoverRef.current = window.setTimeout(cb, 75);
  };
  const cancelHover = () => {
    if (hoverRef.current) {
      window.clearTimeout(hoverRef.current);
      hoverRef.current = null;
    }
  };

  const [flags, setFlags] = useState([
    { id: "f1", name: "自动将拍板结论沉淀到知识库", desc: "协作室决策完成后自动生成文档草稿", on: true, tag: "默认开启" },
    { id: "f2", name: "允许生成免登录临时外链", desc: "关闭后全部现有临时链接会立即停用", on: true, tag: "安全受控" },
    { id: "f3", name: "允许外部 CLI / ACP 节点接入", desc: "受空间访问权限、心跳 TTL 与加密解锁三重限制", on: true, tag: "双内核" },
    { id: "f4", name: "成员离职自动收回未过期访问令牌", desc: "保障团队知识资产安全", on: true, tag: "合规" },
  ]);

  const TOTAL_NODES_POOL = TOTAL_MEMBERS * 2;
  // 零分配快速路径：未筛选时直接按索引 virtualize，杜绝 21,000 次对象构建
  const filteredNodeIndices = useMemo(() => {
    const q = deferredNodeSearch.trim().toLowerCase();
    if (!q && nodeFilter === "all") return null;
    const list: number[] = [];
    for (let i = 0; i < TOTAL_NODES_POOL; i++) {
      const m = getMemberAt(i % TOTAL_MEMBERS);
      const isMine = m.id === CURRENT_USER_ID;
      const healthy = i < nodes.length ? nodes[i].online : i % 3 !== 0;
      if (nodeFilter === "healthy" && !healthy) continue;
      if (nodeFilter === "idle" && healthy) continue;
      if (nodeFilter === "mine" && !isMine) continue;
      if (q && !m.name.toLowerCase().includes(q) && !`relay-${String(i + 1).padStart(4, "0")}`.includes(q)) continue;
      list.push(i);
    }
    return list;
  }, [deferredNodeSearch, nodeFilter, nodes, TOTAL_NODES_POOL]);

  const nodeCount = filteredNodeIndices ? filteredNodeIndices.length : TOTAL_NODES_POOL;

  const nodeCols = 2;
  const nodesRef = useRef<HTMLDivElement>(null);
  const nodesVirt = useVirtualizer({
    count: Math.ceil(nodeCount / nodeCols),
    getScrollElement: () => nodesRef.current,
    estimateSize: () => 88,
    overscan: 5,
  });

  const filteredTools = useMemo(() => {
    const q = deferredToolSearch.trim().toLowerCase();
    return MCP_TOOLS.filter((t) => {
      if (toolCat === "kb" && t.server !== "kb") return false;
      if (toolCat === "orch" && t.server !== "orch") return false;
      if (toolCat === "restricted" && t.status !== "restricted") return false;
      if (q && !t.friendlyName.toLowerCase().includes(q) && !t.technicalName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [deferredToolSearch, toolCat]);

  const activeTool = filteredTools.find((t) => t.id === activeToolId) ?? filteredTools[0] ?? MCP_TOOLS[0];

  // 零分配快速路径：未筛选时直接 O(1) 按索引渲染 10,000 条审计流水
  const filteredAuditIndices = useMemo(() => {
    const q = deferredAuditSearch.trim().toLowerCase();
    if (!q && auditTone === "all") return null;
    const res: number[] = [];
    for (let i = 0; i < TOTAL_AUDITS; i++) {
      const a = getAuditAt(i);
      if (auditTone !== "all" && a.tone !== auditTone) continue;
      if (q && !a.actor.toLowerCase().includes(q) && !a.action.toLowerCase().includes(q) && !a.ip.includes(q)) continue;
      res.push(i);
    }
    return res;
  }, [auditTone, deferredAuditSearch]);

  const auditCount = filteredAuditIndices ? filteredAuditIndices.length : TOTAL_AUDITS;

  const auditRef = useRef<HTMLDivElement>(null);
  const auditVirt = useVirtualizer({
    count: auditCount,
    getScrollElement: () => auditRef.current,
    estimateSize: () => 52,
    overscan: 8,
  });

  const activeNodeOwner = getMemberAt(selectedNodeIdx % TOTAL_MEMBERS);
  const activeNodeBrand = activeNodeOwner.models[selectedNodeIdx % activeNodeOwner.models.length];
  const activeAudit = getAuditAt(selectedAuditIdx);
  const totalTokens = MODEL_USAGE_DATA.reduce((s, d) => s + d.tokens, 0);

  const toneStyle: Record<string, string> = {
    signal: "bg-[var(--signal-soft)] text-[var(--signal-ink)]",
    accent: "bg-[var(--accent-soft)] text-[var(--accent-ink)]",
    warn: "bg-[var(--warn-soft)] text-[var(--warn)]",
    danger: "bg-[var(--danger-soft)] text-[var(--danger)]",
    neutral: "bg-[var(--bg-subtle)] text-[var(--ink-2)]",
  };
  const toneLabel: Record<string, string> = {
    signal: "外链",
    accent: "编排",
    warn: "解锁",
    danger: "异常",
    neutral: "常规",
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[var(--bg-canvas)]">
      {/* 统一丝带感页头 */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b bg-[var(--bg-surface)]/92 px-5 py-2.5 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--signal-soft)] text-[var(--signal-ink)]">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-[15px] font-bold tracking-tight">管理与安全中心</h1>
            <p className="text-[11.5px] text-[var(--ink-muted)]">
              {config.devMode
                ? "agent_relay_nodes · SM2/SM4 解锁 · 42 项 MCP 工具 · 审计流水"
                : "中继节点 · 加密保护 · 42 项可控工具 · 万级审计流水"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-0.5 rounded-full border bg-[var(--bg-subtle)]/75 p-0.5 text-[12px]">
          {[
            { id: "metrics" as const, label: "概览", icon: BarChart3 },
            { id: "nodes" as const, label: "节点", icon: Terminal },
            { id: "security" as const, label: "加密与权限", icon: ShieldCheck },
            { id: "tools" as const, label: "工具 (42)", icon: Wrench },
            { id: "ops" as const, label: "运维", icon: Activity },
            { id: "audit" as const, label: "审计", icon: ScrollText },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "relative flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium transition-colors",
                  active ? "text-[var(--ink)]" : "text-[var(--ink-muted)] hover:text-[var(--ink)]",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="admin-tab-pill"
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                    className="absolute inset-0 rounded-full bg-[var(--bg-surface)] shadow-xs"
                  />
                )}
                <Icon className="relative z-[1] h-3.5 w-3.5" />
                <span className="relative z-[1]">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. 全宽非对称 Bento 概览 */}
      {tab === "metrics" && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[
              { label: "近 1h 任务吞吐", value: "286", badge: "+18%", color: "#2563eb", spark: [120, 165, 198, 245, 180, 232, 286] },
              { label: "调度延迟 P95", value: "1.9s", badge: "稳定", color: "#0d9488", spark: [2.2, 2.0, 2.1, 1.9, 1.7, 2.0, 1.9] },
              { label: "健康中继节点", value: `${nodes.filter((n) => n.online).length}/${nodes.length}`, badge: "心跳正常", color: "#d96b43", spark: [4, 5, 5, 6, 5, 5, 5] },
              { label: "审计流水记录", value: "10,000", badge: "可追溯", color: "#4f6ef7", spark: [62, 68, 74, 80, 88, 94, 100] },
            ].map((s) => (
              <div
                key={s.label}
                className="relative flex items-center justify-between gap-3 overflow-hidden rounded-[18px] border bg-[var(--bg-surface)] px-4 py-3.5"
              >
                <div
                  style={{ backgroundColor: s.color }}
                  className="absolute inset-y-3 left-0 w-[2.5px] rounded-r-full opacity-75"
                />
                <div className="min-w-0 pl-1">
                  <div className="text-[11.5px] text-[var(--ink-muted)]">{s.label}</div>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="text-[22px] font-bold tracking-tight tabular-nums">{s.value}</span>
                    <span
                      style={{ backgroundColor: `${s.color}18`, color: s.color }}
                      className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                    >
                      {s.badge}
                    </span>
                  </div>
                </div>
                <MiniSpark data={s.spark} color={s.color} />
              </div>
            ))}
          </div>

          <div className="grid gap-3.5 lg:grid-cols-[1.5fr_1fr]">
            <div className="rounded-[20px] border bg-[var(--bg-surface)] p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[14px] font-bold">任务吞吐趋势</h2>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-ink)]">
                  近 6 小时实时汇总
                </span>
              </div>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={THROUGHPUT_DATA}>
                    <defs>
                      <linearGradient id="ax-area-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.32} />
                        <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                    <XAxis dataKey="hour" stroke="var(--ink-muted)" fontSize={11} axisLine={false} tickLine={false} />
                    <YAxis stroke="var(--ink-muted)" fontSize={11} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--line-strong)",
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="tasks"
                      name="完成任务"
                      stroke="var(--accent)"
                      fill="url(#ax-area-fill)"
                      strokeWidth={2.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-[20px] border bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-3">
              <div>
                <h2 className="mb-3 text-[14px] font-bold">模型用量分布（千 token）</h2>
                <div className="h-[170px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={MODEL_USAGE_DATA}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                      <XAxis dataKey="model" stroke="var(--ink-muted)" fontSize={11} axisLine={false} tickLine={false} />
                      <YAxis stroke="var(--ink-muted)" fontSize={11} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--line-strong)",
                          borderRadius: 12,
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="tokens" name="用量" radius={[8, 8, 2, 2]}>
                        {MODEL_USAGE_DATA.map((d) => (
                          <Cell key={d.model} fill={d.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 border-t pt-3">
                {MODEL_USAGE_DATA.map((d) => (
                  <div key={d.model} className="flex items-center justify-between text-[11.5px]">
                    <span className="flex items-center gap-1.5 font-medium">
                      <AgentIcon brand={d.brand} size={13} />
                      {d.model}
                    </span>
                    <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                      {Math.round((d.tokens / totalTokens) * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-3.5 lg:grid-cols-3">
            <div className="rounded-[20px] border bg-[var(--bg-surface)] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[13.5px] font-bold">活跃中继节点</h2>
                <button onClick={() => setTab("nodes")} className="text-[11.5px] text-[var(--accent-ink)] hover:underline">
                  管理全部
                </button>
              </div>
              <div className="space-y-2">
                {nodes.slice(0, 4).map((n, idx) => (
                  <div
                    key={n.id}
                    onClick={() => {
                      setSelectedNodeIdx(idx);
                      setTab("nodes");
                    }}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-[12px] border bg-[var(--bg-elevated)] px-3 py-2 text-[12px] hover:border-[var(--accent)]/40"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MemberWithAgentsAvatar
                        initials={n.ownerInitial}
                        hue={n.ownerHue}
                        modelBrand={n.currentModelId.includes("claude") ? "claude" : n.currentModelId.includes("gpt") ? "openai" : n.currentModelId.includes("gemini") ? "gemini" : "deepseek"}
                        size={26}
                      />
                      <div className="min-w-0">
                        <div className="truncate font-mono text-[11px] font-semibold">relay-{String(idx + 1).padStart(4, "0")}</div>
                        <div className="truncate text-[10.5px] text-[var(--ink-muted)]">{n.ownerName}</div>
                      </div>
                    </div>
                    <span className={cn("h-2 w-2 shrink-0 rounded-full", n.online ? "bg-[var(--signal)]" : "bg-[var(--ink-muted)]/40")} />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[20px] border bg-[var(--bg-surface)] p-4 flex flex-col justify-between gap-3" data-trust-zone>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13.5px] font-bold">安全与外链态势</h2>
                  <button onClick={() => setTab("security")} className="text-[11.5px] text-[var(--accent-ink)] hover:underline">
                    查看策略
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-[12px] border bg-[var(--bg-elevated)] p-3">
                    <div className="text-[10.5px] text-[var(--ink-muted)]">加密状态</div>
                    <div className="mt-0.5 text-[13.5px] font-bold text-[var(--signal-ink)]">
                      {unlocked ? `解锁中 ${unlockMins}m` : "SM2/SM4 锁定"}
                    </div>
                  </div>
                  <div className="rounded-[12px] border bg-[var(--bg-elevated)] p-3">
                    <div className="text-[10.5px] text-[var(--ink-muted)]">异常回调队列</div>
                    <div className="mt-0.5 text-[13.5px] font-bold text-[var(--warn)] tabular-nums">
                      {dlqItems.length} 条待重投
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5 rounded-[12px] border bg-[var(--bg-elevated)]/65 px-3 py-2.5 text-[11.5px] text-[var(--ink-2)]">
                  <div className="flex items-center justify-between">
                    <span>临时只读外链默认 TTL</span>
                    <span className="font-mono font-semibold tabular-nums">72h</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>高敏工具执行策略</span>
                    <span className="font-semibold text-[var(--signal-ink)]">人工确认门</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setTab("ops")}
                className="w-full rounded-full bg-[var(--accent-soft)] py-2 text-[12px] font-semibold text-[var(--accent-ink)] hover:opacity-90"
              >
                前往运维队列处理
              </button>
            </div>

            <div className="rounded-[20px] border bg-[var(--bg-surface)] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[13.5px] font-bold">最近审计流</h2>
                <button onClick={() => setTab("audit")} className="text-[11.5px] text-[var(--accent-ink)] hover:underline">
                  查看全部
                </button>
              </div>
              <div className="space-y-2">
                {[0, 1, 2, 3].map((idx) => {
                  const a = getAuditAt(idx);
                  return (
                    <div
                      key={a.id}
                      onClick={() => {
                        setSelectedAuditIdx(idx);
                        setTab("audit");
                      }}
                      className="flex cursor-pointer items-center justify-between gap-2 rounded-[12px] border bg-[var(--bg-elevated)] px-3 py-2 text-[11.5px] hover:border-[var(--accent)]/40"
                    >
                      <span className="truncate font-semibold shrink-0">{a.actor}</span>
                      <span className="truncate text-[var(--ink-2)] flex-1 text-center">{a.action}</span>
                      <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">{a.time.slice(11)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. 节点 Master-Detail 分栏卡片池（消灭宽表格！） */}
      {tab === "nodes" && (
        <div className="flex flex-1 min-h-0 overflow-hidden">
          <div className="flex flex-1 min-w-0 flex-col bg-[var(--bg-canvas)]">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b bg-[var(--bg-surface)] px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex w-64 items-center gap-2 rounded-full border bg-[var(--bg-subtle)]/70 px-3 py-1.5 focus-within:border-[var(--accent)]">
                  <Search className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <input
                    value={nodeSearch}
                    onChange={(e) => setNodeSearch(e.target.value)}
                    placeholder={`搜 ${formatCount(TOTAL_NODES_POOL)} 个节点…`}
                    className="w-full bg-transparent text-[12px] outline-none"
                  />
                </div>
                {[
                  { id: "all" as const, label: "全部" },
                  { id: "healthy" as const, label: "活跃心跳" },
                  { id: "idle" as const, label: "静默" },
                  { id: "mine" as const, label: "我的" },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setNodeFilter(f.id)}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors",
                      nodeFilter === f.id ? "bg-[var(--ink)] text-[var(--bg-canvas)]" : "bg-[var(--bg-subtle)] text-[var(--ink-2)]",
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                {formatCount(nodeCount)} 个节点 · 悬停即预览
              </span>
            </div>

            <div ref={nodesRef} className="flex-1 overflow-y-auto p-4">
              <div style={{ height: `${nodesVirt.getTotalSize()}px`, position: "relative" }}>
                {nodesVirt.getVirtualItems().map((vRow) => {
                  const startIdx = vRow.index * nodeCols;
                  const endIdx = Math.min(nodeCount, startIdx + nodeCols);
                  const rowIds: number[] = [];
                  for (let p = startIdx; p < endIdx; p++) {
                    rowIds.push(filteredNodeIndices ? filteredNodeIndices[p] : p);
                  }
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
                      className="grid gap-2.5 pb-2.5 sm:grid-cols-2"
                    >
                      {rowIds.map((realIdx) => {
                        const owner = getMemberAt(realIdx % TOTAL_MEMBERS);
                        const healthy = realIdx < nodes.length ? nodes[realIdx].online : realIdx % 3 !== 0;
                        const worktree = realIdx % 2 === 0;
                        const safeMode = realIdx === 0 || realIdx % 5 !== 0;
                        const roomsCount = (realIdx % 6) + 1;
                        const modelBrand = owner.models[realIdx % owner.models.length];
                        const ribbon = MODEL_RIBBONS[modelBrand];
                        const selected = selectedNodeIdx === realIdx;
                        return (
                          <button
                            key={realIdx}
                            type="button"
                            onMouseEnter={() => scheduleHover(() => setSelectedNodeIdx(realIdx))}
                            onMouseLeave={cancelHover}
                            onClick={() => setSelectedNodeIdx(realIdx)}
                            style={{ borderColor: selected ? ribbon.accent : undefined }}
                            className="relative flex h-[78px] items-center justify-between gap-3 overflow-hidden rounded-[15px] border bg-[var(--bg-surface)] px-3.5 text-left transition-colors hover:border-[var(--line-strong)]"
                          >
                            <div
                              style={{ background: `linear-gradient(90deg, ${ribbon.from}, ${ribbon.to})` }}
                              className={cn("absolute inset-x-0 top-0 h-[2px]", selected ? "opacity-100" : "opacity-35")}
                            />
                            <div className="flex items-center gap-2.5 min-w-0">
                              <MemberWithAgentsAvatar initials={owner.initials} hue={owner.hue} modelBrand={modelBrand} size={34} />
                              <div className="min-w-0">
                                <div className="truncate font-mono text-[12px] font-bold">
                                  relay-{String(realIdx + 1).padStart(4, "0")}
                                </div>
                                <div className="truncate text-[11px] text-[var(--ink-muted)]">
                                  {owner.name} · {roomsCount} 个协作室
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1.5 shrink-0">
                              <span className={cn("h-2 w-2 rounded-full", healthy ? "bg-[var(--signal)]" : "bg-[var(--ink-muted)]/35")} />
                              <div className="flex items-center gap-1 text-[10px]">
                                {worktree && <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[var(--ink-2)]">隔离树</span>}
                                {safeMode && <Lock className="h-3 w-3 text-[var(--signal)]" />}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <aside className="hidden lg:flex w-[304px] shrink-0 flex-col border-l border-[var(--line)]/65 bg-[var(--bg-surface)]/75 backdrop-blur-sm">
            <div
              style={{ background: `linear-gradient(90deg, ${MODEL_RIBBONS[activeNodeBrand].from}, ${MODEL_RIBBONS[activeNodeBrand].to})` }}
              className="h-[2.5px] shrink-0"
            />
            <div className="px-5 pb-4 pt-5 flex items-center gap-3">
              <MemberWithAgentsAvatar
                initials={activeNodeOwner.initials}
                hue={activeNodeOwner.hue}
                modelBrand={activeNodeBrand}
                size={44}
              />
              <div className="min-w-0">
                <div className="font-mono text-[15px] font-bold tracking-tight">relay-{String(selectedNodeIdx + 1).padStart(4, "0")}</div>
                <div className="truncate text-[12px] text-[var(--ink-2)]">归属：{activeNodeOwner.name}</div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 space-y-5">
              <div className="border-t border-[var(--line)]/70 pt-4 space-y-2">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-semibold text-[var(--ink-muted)]">心跳延迟</span>
                  <span className="font-mono font-semibold text-[var(--signal-ink)] tabular-nums">24 ms</span>
                </div>
                <MiniSpark data={[31, 26, 29, 22, 25, 24, 24]} color="var(--signal)" fill className="h-12 w-full" />
              </div>

              <div className="divide-y divide-[var(--line)]/60 border-y border-[var(--line)]/70 text-[12px]">
                <div className="flex items-center justify-between py-2.5"><span className="text-[var(--ink-muted)]">独立工作树</span><span className="font-semibold">{selectedNodeIdx % 2 === 0 ? "已开启" : "共享目录"}</span></div>
                <div className="flex items-center justify-between py-2.5"><span className="text-[var(--ink-muted)]">安全模式</span><span className="font-semibold">{selectedNodeIdx === 0 || selectedNodeIdx % 5 !== 0 ? "已启用" : "已放宽"}</span></div>
                <div className="flex items-center justify-between py-2.5"><span className="text-[var(--ink-muted)]">挂载房间</span><span className="font-mono tabular-nums">{(selectedNodeIdx % 6) + 1}</span></div>
                <div className="flex items-center justify-between py-2.5"><span className="text-[var(--ink-muted)]">主力品牌</span><span className="flex items-center gap-1.5 font-medium"><AgentIcon brand={activeNodeBrand} size={13} />{activeNodeBrand}</span></div>
              </div>

              <div className="flex gap-2 pb-4">
                <button
                  onClick={() => toast(`已向 relay-${String(selectedNodeIdx + 1).padStart(4, "0")} 发送心跳探针`)}
                  className="flex-1 rounded-full bg-[var(--accent)] py-2 text-[12px] font-semibold text-white transition-opacity hover:opacity-92"
                >
                  重连探测
                </button>
                <button
                  onClick={() => toast("演示模式：已暂停该节点任务认领")}
                  className="flex-1 rounded-full bg-[var(--bg-subtle)] py-2 text-[12px] font-medium text-[var(--ink)] transition-colors hover:bg-[var(--line)]"
                >
                  暂停认领
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* 3. 全宽 12 列加密与权限 Bento */}
      {tab === "security" && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="relative overflow-hidden rounded-[22px] border bg-[var(--bg-surface)] p-6 space-y-4" data-trust-zone>
                <AgentSilkRibbon idSuffix="sec-unlock" ribbon={unlocked ? MODEL_RIBBONS.claude : MODEL_RIBBONS.openai} subtle />
                <div className="relative z-[1] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--signal-soft)] text-[var(--signal)]">
                      <Lock className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-[15.5px] font-bold">敏感资料限时内存解锁</h2>
                      <p className="text-[11.5px] text-[var(--ink-muted)]">
                        {config.devMode ? "SM2+SM4 · POST /api/v1/e2ee/mcp-unlock" : "超时自动锁回内存密钥，不落盘留痕"}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-[11.5px] font-semibold",
                      unlocked ? "bg-[var(--warn-soft)] text-[var(--warn)]" : "bg-[var(--signal-soft)] text-[var(--signal-ink)]",
                    )}
                  >
                    {unlocked ? `解锁中 · ${unlockMins} 分钟` : "已安全锁定"}
                  </span>
                </div>

                <div className="relative z-[1] space-y-2">
                  <div className="flex justify-between text-[12px]">
                    <span className="text-[var(--ink-2)]">临时授权时长</span>
                    <span className="font-mono font-semibold tabular-nums">{unlockMins} 分钟</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={60}
                    step={5}
                    value={unlockMins}
                    onChange={(e) => setUnlockMins(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[var(--bg-subtle)] accent-[var(--accent)]"
                  />
                </div>

                <button
                  onClick={() => {
                    setUnlocked((v) => !v);
                    toast(unlocked ? "已立即锁回加密资料" : `已临时解锁 ${unlockMins} 分钟（到期自动收回）`);
                  }}
                  className={cn(
                    "relative z-[1] w-full rounded-full py-2.5 text-[13px] font-semibold transition-opacity hover:opacity-92",
                    unlocked ? "bg-[var(--ink)] text-[var(--bg-canvas)]" : "bg-[var(--accent)] text-white",
                  )}
                >
                  {unlocked ? "立即重新锁定" : `开启 ${unlockMins} 分钟临时解锁`}
                </button>
              </div>

              <div className="rounded-[22px] border bg-[var(--bg-surface)] p-5 space-y-3" data-trust-zone>
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4.5 w-4.5 text-[var(--accent)]" />
                  <h2 className="text-[14.5px] font-bold">空间访问权限矩阵</h2>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {[
                    { name: "核心发版与规范", scope: "研发与管理者可写", badge: "继承上级" },
                    { name: "产品设计与体验", scope: "全员可阅 · 管理员可改", badge: "独立设置" },
                    { name: "客户交付与模板", scope: "允许临时只读外链", badge: "受控开放" },
                  ].map((s) => (
                    <div key={s.name} className="rounded-[14px] border bg-[var(--bg-elevated)] p-3.5 space-y-1.5">
                      <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-2)]">
                        {s.badge}
                      </span>
                      <div className="text-[13px] font-bold">{s.name}</div>
                      <div className="text-[11px] text-[var(--ink-muted)]">{s.scope}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3 lg:col-span-5">
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { title: "个人访问令牌", desc: "支持细粒度有效期与随时吊销", count: "6 枚" },
                  { title: "第三方应用授权", desc: "已接入的 OAuth 桌面客户端", count: "2 个" },
                  { title: "桌面消息推送", desc: "拍板提醒实时直达浏览器", count: "已开启" },
                  { title: "回调通知钩子", desc: "文档更新与任务完成自动外发", count: "4 条" },
                ].map((item) => (
                  <button
                    key={item.title}
                    onClick={() => toast(`已进入「${item.title}」管理（演示）`)}
                    className="flex flex-col justify-between rounded-[18px] border bg-[var(--bg-surface)] p-4 text-left transition-colors hover:border-[var(--accent)]/45"
                  >
                    <span className="w-fit rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--accent-ink)]">
                      {item.count}
                    </span>
                    <div className="mt-3">
                      <div className="text-[13.5px] font-bold">{item.title}</div>
                      <div className="mt-1 text-[11.5px] text-[var(--ink-muted)]">{item.desc}</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="rounded-[20px] border bg-[var(--bg-surface)] p-5 space-y-2.5">
                <div className="text-[13.5px] font-bold">零信任底线检查</div>
                {[
                  "未解锁加密文档绝不进入模型上下文",
                  "临时只读外链默认 72 小时，支持秒级吊销",
                  "所有高敏工具强制二次人工确认门",
                ].map((line) => (
                  <div key={line} className="flex items-center gap-2 text-[12px] text-[var(--ink-2)]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--signal)]" />
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. 全宽工具浏览器 + 右侧检查器 */}
      {tab === "tools" && (
        <div className="flex flex-1 min-h-0 overflow-hidden">
          <div className="flex flex-1 min-w-0 flex-col">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b bg-[var(--bg-surface)] px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex w-60 items-center gap-2 rounded-full border bg-[var(--bg-subtle)]/70 px-3 py-1.5">
                  <Search className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <input
                    value={toolSearch}
                    onChange={(e) => setToolSearch(e.target.value)}
                    placeholder="搜索 42 项可控工具…"
                    className="w-full bg-transparent text-[12px] outline-none"
                  />
                </div>
                {[
                  { id: "all" as const, label: "全部 (42)" },
                  { id: "kb" as const, label: "知识库 (21)" },
                  { id: "orch" as const, label: "协作编排 (21)" },
                  { id: "restricted" as const, label: "需确认" },
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setToolCat(c.id)}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11.5px] font-medium",
                      toolCat === c.id ? "bg-[var(--ink)] text-[var(--bg-canvas)]" : "bg-[var(--bg-subtle)] text-[var(--ink-2)]",
                    )}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <span className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">命中 {filteredTools.length} 项</span>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredTools.map((tool) => {
                  const active = activeTool.id === tool.id;
                  const pct = Math.min(100, Math.round((tool.calls24h / 1500) * 100));
                  const barColor = tool.server === "kb" ? "#4f6ef7" : "#d96b43";
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onMouseEnter={() => scheduleHover(() => setActiveToolId(tool.id))}
                      onMouseLeave={cancelHover}
                      onClick={() => setActiveToolId(tool.id)}
                      className={cn(
                        "flex flex-col justify-between gap-2.5 rounded-[15px] border bg-[var(--bg-surface)] p-3.5 text-left transition-colors hover:border-[var(--line-strong)]",
                        active && "border-[var(--accent)] bg-[var(--bg-elevated)]",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-bold">{tool.friendlyName}</div>
                          <div className="truncate font-mono text-[10.5px] text-[var(--ink-muted)]">
                            {tool.technicalName}
                          </div>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            tool.status === "enabled" ? "bg-[var(--signal-soft)] text-[var(--signal-ink)]" : "bg-[var(--warn-soft)] text-[var(--warn)]",
                          )}
                        >
                          {tool.status === "enabled" ? "启用" : "确认"}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10.5px] text-[var(--ink-muted)]">
                          <span>{tool.server === "kb" ? "知识库" : "协作编排"}</span>
                          <span className="font-mono tabular-nums">{tool.calls24h} 次/24h</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <aside className="hidden lg:flex w-[300px] shrink-0 flex-col border-l border-[var(--line)]/65 bg-[var(--bg-surface)]/75 backdrop-blur-sm">
            <div
              style={{ background: activeTool.server === "kb" ? "#4f6ef7" : "#d96b43" }}
              className="h-[2.5px] shrink-0"
            />
            <div className="p-5 space-y-5">
              <div className="space-y-1">
                <span className="inline-flex rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-ink)]">
                  {activeTool.server === "kb" ? "/mcp/kb" : "/mcp/orch"}
                </span>
                <h3 className="pt-1 text-[16px] font-bold tracking-tight">{activeTool.friendlyName}</h3>
                <div className="font-mono text-[11.5px] text-[var(--ink-muted)]">{activeTool.technicalName}</div>
              </div>

              <div className="border-t border-[var(--line)]/70 pt-4 space-y-2">
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-[var(--ink-muted)]">24h 调用趋势</span>
                  <span className="font-mono font-semibold tabular-nums">{activeTool.calls24h}</span>
                </div>
                <MiniSpark
                  data={[12, 24, 19, 32, 28, 36, 40]}
                  color={activeTool.server === "kb" ? "#4f6ef7" : "#d96b43"}
                  fill
                  className="h-12 w-full"
                />
              </div>

              <div className="divide-y divide-[var(--line)]/60 border-y border-[var(--line)]/70 text-[12px]">
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-[var(--ink-muted)]">执行策略</span>
                  <span className="font-semibold">{activeTool.status === "enabled" ? "自动允许" : "人工确认门"}</span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-[var(--ink-muted)]">审计留痕</span>
                  <span className="font-semibold text-[var(--signal-ink)]">全量记录</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* 5. 全宽两列运维与开关 Bento */}
      {tab === "ops" && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
            <div className="space-y-3.5">
              <div className="rounded-[20px] border bg-[var(--bg-surface)] p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[15px] font-bold">失败回调任务队列</h2>
                    <p className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
                      待重试 <strong className="text-[var(--ink)] tabular-nums">{dlqItems.length}</strong> 条
                      {config.devMode ? " · outbox_dead_letters" : ""}
                    </p>
                  </div>
                  <button
                    disabled={dlqItems.length === 0}
                    onClick={() => {
                      setDlqItems([]);
                      toast("已重新投递全部异常回调任务");
                    }}
                    className="flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-1.5 text-[12px] font-semibold text-white disabled:opacity-45"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    全部重投
                  </button>
                </div>

                {dlqItems.length === 0 ? (
                  <div className="rounded-[14px] border border-dashed py-8 text-center text-[12.5px] text-[var(--signal-ink)]">
                    队列已清空，所有回调任务投递正常
                  </div>
                ) : (
                  <div className="space-y-2">
                    {dlqItems.map((item) => (
                      <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[13px] border bg-[var(--bg-elevated)] p-3">
                        <div className="min-w-0">
                          <div className="truncate font-mono text-[11.5px] font-semibold">{item.target}</div>
                          <div className="text-[11px] text-[var(--danger)]">{item.reason} · {item.ago} · 第 {item.attempts} 次</div>
                        </div>
                        <button
                          onClick={() => {
                            setDlqItems((prev) => prev.filter((x) => x.id !== item.id));
                            toast(`已重投 ${item.id}`);
                          }}
                          className="rounded-full border bg-[var(--bg-surface)] px-3 py-1 text-[11.5px] font-medium hover:border-[var(--accent)]"
                        >
                          重投
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-[20px] border bg-[var(--bg-surface)] p-5 space-y-3">
                <div className="flex items-center gap-1.5 text-[13.5px] font-bold">
                  <Zap className="h-4 w-4 text-[var(--signal)]" />
                  核心子系统健康度
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {[
                    { name: "知识库检索引擎", value: 99, label: "P95 42ms" },
                    { name: "编排事件总线", value: 97, label: "无积压" },
                    { name: "中继心跳网关", value: 94, label: "5/6 活跃" },
                    { name: "对象与密文存储", value: 100, label: "正常" },
                  ].map((h) => (
                    <div key={h.name} className="rounded-[12px] border bg-[var(--bg-elevated)] p-3 space-y-1.5">
                      <div className="flex justify-between text-[11.5px]">
                        <span className="font-semibold">{h.name}</span>
                        <span className="font-mono text-[var(--signal-ink)]">{h.label}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div className="h-full rounded-full bg-[var(--signal)]" style={{ width: `${h.value}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-[14px] font-bold px-1">
                <ToggleLeft className="h-4 w-4 text-[var(--accent)]" />
                全局功能开关
              </div>
              {flags.map((f) => (
                <div
                  key={f.id}
                  className="flex w-full items-center justify-between gap-4 rounded-[16px] border bg-[var(--bg-surface)] p-4 text-left"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-bold">{f.name}</span>
                      <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-2)]">
                        {f.tag}
                      </span>
                    </div>
                    <div className="text-[11.5px] text-[var(--ink-muted)]">{f.desc}</div>
                  </div>
                  <Switch
                    checked={f.on}
                    onCheckedChange={(checked) =>
                      setFlags((prev) => prev.map((x) => (x.id === f.id ? { ...x, on: checked } : x)))
                    }
                    ariaLabel={f.name}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. 审计 Master-Detail 时间线（消灭 Excel 宽表格！） */}
      {tab === "audit" && (
        <div className="flex flex-1 min-h-0 overflow-hidden">
          <div className="flex flex-1 min-w-0 flex-col bg-[var(--bg-surface)]">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex w-60 items-center gap-2 rounded-full border bg-[var(--bg-subtle)]/70 px-3 py-1.5">
                  <Search className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <input
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="搜操作人、行为或 IP…"
                    className="w-full bg-transparent text-[12px] outline-none"
                  />
                </div>
                {[
                  { id: "all" as const, label: "全部" },
                  { id: "accent" as const, label: "编排" },
                  { id: "signal" as const, label: "外链" },
                  { id: "warn" as const, label: "解锁" },
                  { id: "danger" as const, label: "异常" },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setAuditTone(f.id)}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11.5px] font-medium",
                      auditTone === f.id ? "bg-[var(--ink)] text-[var(--bg-canvas)]" : "bg-[var(--bg-subtle)] text-[var(--ink-2)]",
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                {formatCount(auditCount)} 条 · 悬停即预览
              </span>
            </div>

            <div ref={auditRef} className="flex-1 overflow-y-auto px-3 py-2">
              <div style={{ height: `${auditVirt.getTotalSize()}px`, position: "relative" }}>
                {auditVirt.getVirtualItems().map((vRow) => {
                  const realIdx = filteredAuditIndices ? filteredAuditIndices[vRow.index] : vRow.index;
                  const a = getAuditAt(realIdx);
                  const active = selectedAuditIdx === realIdx;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onMouseEnter={() => scheduleHover(() => setSelectedAuditIdx(realIdx))}
                      onMouseLeave={cancelHover}
                      onClick={() => setSelectedAuditIdx(realIdx)}
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: "100%",
                        height: "48px",
                        transform: `translateY(${vRow.start}px)`,
                        contain: "layout style paint",
                      }}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-[10px] border px-3 text-left text-[12px] transition-colors",
                        active
                          ? "border-[var(--accent)]/40 bg-[var(--accent-soft)]/50"
                          : "border-transparent hover:bg-[var(--bg-subtle)]/55",
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <MemberWithAgentsAvatar
                          initials={a.actorInitial}
                          hue={a.actorHue}
                          modelBrand={a.actorModels[0]}
                          size={26}
                        />
                        <span className="shrink-0 font-semibold">{a.actor}</span>
                        <span className={cn("truncate rounded-full px-2 py-0.5 text-[11px] font-medium", toneStyle[a.tone])}>
                          {a.action}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-3 font-mono text-[10.5px] text-[var(--ink-muted)] tabular-nums">
                        <span className="hidden sm:inline">{a.ip}</span>
                        <span>{a.time.slice(11)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <aside className="hidden lg:flex w-[312px] shrink-0 flex-col border-l border-[var(--line)]/65 bg-[var(--bg-surface)]/75 backdrop-blur-sm">
            <div
              style={{
                background: `linear-gradient(90deg, ${MODEL_RIBBONS[activeAudit.actorModels[0] ?? "gemini"].from}, ${MODEL_RIBBONS[activeAudit.actorModels[0] ?? "gemini"].to})`,
              }}
              className="h-[2.5px] shrink-0"
            />
            <div className="p-5 space-y-5 flex-1 overflow-y-auto">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold text-[var(--ink-muted)]">{activeAudit.id}</span>
                  <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-semibold", toneStyle[activeAudit.tone])}>
                    {toneLabel[activeAudit.tone] ?? activeAudit.tone}
                  </span>
                </div>
                <div className="text-[15px] font-bold leading-snug tracking-tight">{activeAudit.action}</div>
                <div className="font-mono text-[11px] text-[var(--ink-muted)]">{activeAudit.time}</div>
              </div>

              <div className="flex items-center gap-3 border-y border-[var(--line)]/70 py-3">
                <MemberWithAgentsAvatar
                  initials={activeAudit.actorInitial}
                  hue={activeAudit.actorHue}
                  modelBrand={activeAudit.actorModels[0]}
                  size={34}
                />
                <div className="min-w-0">
                  <div className="text-[13px] font-bold">{activeAudit.actor}</div>
                  <div className="font-mono text-[11px] text-[var(--ink-muted)]">{activeAudit.ip}</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--ink-muted)]">
                  <span>事件载荷</span>
                  <button
                    onClick={async () => {
                      await copyToClipboard(activeAudit.id);
                      toast(`已复制事件 ID：${activeAudit.id}`);
                    }}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] text-[var(--accent-ink)] hover:bg-[var(--accent-soft)]"
                  >
                    <Copy className="h-3 w-3" />
                    复制 ID
                  </button>
                </div>
                <pre className="whitespace-pre-wrap break-all rounded-[12px] bg-[var(--bg-code)] p-3.5 font-mono text-[11px] leading-relaxed text-[var(--ink-2)]">
{`{
  "id": "${activeAudit.id}",
  "actor": "${activeAudit.actor}",
  "endpoint": "${activeAudit.tech}",
  "ip": "${activeAudit.ip}"
}`}
                </pre>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
