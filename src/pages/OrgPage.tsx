import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Tree } from "react-arborist";
import { useVirtualizer } from "@tanstack/react-virtual";
import { motion } from "motion/react";
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import dagre from "@dagrejs/dagre";
import {
  ArrowRight,
  Building2,
  Check,
  ChevronRight,
  Copy,
  LayoutGrid,
  List,
  Lock,
  MessageSquare,
  Network,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  Workflow,
  X,
} from "lucide-react";
import {
  AGENT_INSTANCES,
  CURRENT_USER_ID,
  MODEL_CATALOG,
  ORG_TREE_DATA,
  TOTAL_MEMBERS,
  getMemberAt,
  getModelOption,
  type MemberItem,
  type ModelBrand,
  type OrgTreeNode,
} from "@/data/mockData";
import { AgentIcon, MemberWithAgentsAvatar, ProtocolTag } from "@/components/AgentAvatar";
import { AgentSilkRibbon, MODEL_RIBBONS } from "@/components/canvas/agentBrandTheme";
import { Select } from "@/components/ui/Select";
import { useTheme } from "@/lib/theme";
import { cn, copyToClipboard, formatCount } from "@/lib/utils";

interface OrgChartData extends Record<string, unknown> {
  name: string;
  head: string;
  headInitial: string;
  headHue: string;
  headAgentCount: number;
  headModels: ModelBrand[];
  count: number;
}

function OrgCardNode({ data }: NodeProps<Node<OrgChartData>>) {
  const brand = data.headModels[0] ?? "claude";
  const ribbon = MODEL_RIBBONS[brand];
  return (
    <div
      style={{ borderColor: `color-mix(in srgb, ${ribbon.accent} 32%, var(--line))` }}
      className="relative w-[252px] overflow-hidden rounded-[18px] border bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-float)]"
    >
      <AgentSilkRibbon idSuffix={`org-${data.name}`} ribbon={ribbon} subtle />
      <Handle
        type="target"
        position={Position.Top}
        style={{ background: ribbon.accent }}
        className="!h-2 !w-2 !border-2 !border-[var(--bg-surface)]"
      />
      <div className="relative z-[1] flex items-center justify-between gap-2">
        <span className="text-[13.5px] font-bold tracking-tight">{data.name}</span>
        <span
          style={{
            backgroundColor: `${ribbon.accent}18`,
            color: ribbon.accent,
          }}
          className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums"
        >
          {formatCount(data.count)} 人
        </span>
      </div>
      <div className="relative z-[1] mt-3 flex items-center justify-between gap-2 border-t border-[var(--line)]/70 pt-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <MemberWithAgentsAvatar
            initials={data.headInitial}
            hue={data.headHue}
            modelBrand={brand}
            size={32}
          />
          <div className="min-w-0">
            <div className="truncate text-[12px] font-semibold">{data.head}</div>
            <div className="text-[10.5px] text-[var(--ink-muted)] tabular-nums">{data.headAgentCount} 个智能体</div>
          </div>
        </div>
        <div className="flex items-center -space-x-1">
          {data.headModels.slice(0, 3).map((b) => (
            <span
              key={b}
              className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--bg-surface)] bg-[var(--bg-elevated)] shadow-xs"
            >
              <AgentIcon brand={b} size={11} />
            </span>
          ))}
        </div>
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ background: ribbon.accent }}
        className="!h-2 !w-2 !border-2 !border-[var(--bg-surface)]"
      />
    </div>
  );
}

const ORG_NODE_TYPES = { orgCard: OrgCardNode };

function buildOrgGraph() {
  const nodes: Node<OrgChartData>[] = [];
  const edges: Edge[] = [];
  const walk = (item: OrgTreeNode, parentId?: string) => {
    nodes.push({
      id: item.id,
      type: "orgCard",
      position: { x: 0, y: 0 },
      data: {
        name: item.name,
        head: item.head,
        headInitial: item.headInitial,
        headHue: item.headHue,
        headAgentCount: item.headAgentCount,
        headModels: item.headModels,
        count: item.count,
      },
    });
    if (parentId) {
      const brand = item.headModels[0] ?? "gemini";
      edges.push({
        id: `${parentId}-${item.id}`,
        source: parentId,
        target: item.id,
        type: "default",
        animated: item.count > 2000,
        style: { stroke: MODEL_RIBBONS[brand].accent, strokeWidth: 1.8, opacity: 0.72 },
      });
    }
    item.children?.forEach((c) => walk(c, item.id));
  };
  ORG_TREE_DATA.forEach((root) => walk(root));

  const g = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "TB", ranksep: 78, nodesep: 38 });
  nodes.forEach((n) => g.setNode(n.id, { width: 252, height: 112 }));
  edges.forEach((e) => g.setEdge(e.source, e.target));
  dagre.layout(g);
  return {
    nodes: nodes.map((n) => {
      const p = g.node(n.id);
      return { ...n, position: { x: p.x - 126, y: p.y - 56 } };
    }),
    edges,
  };
}

const DEPT_STATS = [
  { id: "dept-ops", name: "交付与运维", count: 4530, color: "#0d9488" },
  { id: "dept-prod", name: "产品设计部", count: 2150, color: "#d96b43" },
  { id: "dept-sec", name: "安全与合规", count: 1480, color: "#2563eb" },
  { id: "dept-orch", name: "智能编排组", count: 1220, color: "#4f6ef7" },
  { id: "dept-kb", name: "知识引擎组", count: 1120, color: "#7c3aed" },
];

export function OrgPage() {
  const navigate = useNavigate();
  const { toast, config } = useTheme();
  const [tab, setTab] = useState<"directory" | "chart" | "contacts">("directory");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [deptFilter, setDeptFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [activeMemberId, setActiveMemberId] = useState<string>(CURRENT_USER_ID);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const hoverTimerRef = useRef<number | null>(null);
  const schedulePreviewMember = (id: string) => {
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      setActiveMemberId(id);
    }, 85);
  };
  const cancelPreviewMember = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };
  const [myModels, setMyModels] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      AGENT_INSTANCES.filter((a) => a.ownerId === CURRENT_USER_ID).map((a) => [a.id, a.currentModelId]),
    ),
  );
  const [requests, setRequests] = useState([
    {
      id: "r1",
      name: "顾云舟",
      initial: "顾",
      hue: "#0e7490",
      brand: "gemini" as const,
      dept: "合作伙伴 · 外部顾问",
      note: "请求接入 1 个智能体节点到「Obsidian 迁移工作群」，仅限知识检索与双链核对。",
      time: "18 分钟前",
      handled: "" as "" | "approved" | "declined",
    },
    {
      id: "r2",
      name: "唐思源",
      initial: "唐",
      hue: "#7c3aed",
      brand: "deepseek" as const,
      dept: "研发中心 · 智能编排组",
      note: "申请协作室管理员权限，用于维护发版自动回归流与人工放行门。",
      time: "1 小时前",
      handled: "" as "" | "approved" | "declined",
    },
  ]);

  const orgGraph = useMemo(() => buildOrgGraph(), []);

  // 零分配快速路径：未筛选时直接 O(1) 按索引读取缓存，杜绝每次渲染循环 10,500 次
  const isUnfiltered =
    (deptFilter === "all" || deptFilter === "root-co") &&
    roleFilter === "all" &&
    !deferredSearch.trim();

  const filteredMemberIndices = useMemo(() => {
    if (isUnfiltered) return null;
    const q = deferredSearch.trim().toLowerCase();
    const list: number[] = [];
    for (let i = 0; i < TOTAL_MEMBERS; i++) {
      const m = getMemberAt(i);
      if (deptFilter !== "all" && deptFilter !== "root-co" && m.deptId !== deptFilter) continue;
      if (roleFilter !== "all" && m.roleKey !== roleFilter) continue;
      if (q && !m.name.toLowerCase().includes(q) && !m.email.toLowerCase().includes(q) && !m.dept.includes(q)) continue;
      list.push(i);
    }
    return list;
  }, [deferredSearch, deptFilter, isUnfiltered, roleFilter]);

  const memberCount = filteredMemberIndices ? filteredMemberIndices.length : TOTAL_MEMBERS;
  const getVisibleMember = (pos: number): MemberItem =>
    getMemberAt(filteredMemberIndices ? filteredMemberIndices[pos] : pos);

  const activeMember = useMemo(() => {
    if (isUnfiltered) {
      const numeric = activeMemberId.startsWith("m-") ? Number(activeMemberId.slice(2)) - 1 : 0;
      if (Number.isInteger(numeric) && numeric >= 0 && numeric < TOTAL_MEMBERS) {
        return getMemberAt(numeric);
      }
      return getMemberAt(0);
    }
    const foundIdx = filteredMemberIndices?.find((idx) => getMemberAt(idx).id === activeMemberId);
    if (foundIdx !== undefined) return getMemberAt(foundIdx);
    return filteredMemberIndices && filteredMemberIndices.length > 0
      ? getMemberAt(filteredMemberIndices[0])
      : getMemberAt(0);
  }, [activeMemberId, filteredMemberIndices, isUnfiltered]);

  // 卡片视图虚拟化（每行 3 张；GPU contain 隔离避免大列表滚动重排）
  const cols = inspectorOpen ? 3 : 4;
  const rowCount = viewMode === "grid" ? Math.ceil(memberCount / cols) : memberCount;

  const scrollerRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollerRef.current,
    estimateSize: () => (viewMode === "grid" ? 142 : 52),
    overscan: 5,
  });

  const selectedCount = Object.values(selected).filter(Boolean).length;
  const pendingReqCount = requests.filter((r) => !r.handled).length;
  const activeRibbon = MODEL_RIBBONS[activeMember.models[0] ?? "claude"];

  const activeMemberAgents = useMemo(() => {
    const exact = AGENT_INSTANCES.filter((a) => a.ownerId === activeMember.id);
    if (exact.length > 0) return exact;
    return activeMember.models.slice(0, activeMember.agentCount).map((brand, idx) => ({
      id: `${activeMember.id}-ag-${idx}`,
      handle: `${activeMember.id}-node-${idx + 1}`,
      displayName: `节点 #${idx + 1}`,
      ownerId: activeMember.id,
      ownerName: activeMember.name,
      ownerInitial: activeMember.initials,
      ownerHue: activeMember.hue,
      runtime: idx % 2 === 0 ? ("cli" as const) : ("relay" as const),
      protocol: activeMember.protocols[idx % activeMember.protocols.length] ?? ("ACP" as const),
      device: `节点 #${idx + 1}`,
      role: idx === 0 ? "方案分析与改动" : idx === 1 ? "核验与回归" : "知识检索整理",
      status: "idle" as const,
      online: true,
      heartbeatAgo: "刚刚",
      currentModelId:
        brand === "claude"
          ? "claude-opus"
          : brand === "openai"
            ? "gpt-5-codex"
            : brand === "gemini"
              ? "gemini-25-pro"
              : "deepseek-r1",
      supportedModelIds: MODEL_CATALOG.map((c) => c.id),
      poolTags: [],
    }));
  }, [activeMember]);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[var(--bg-canvas)]">
      {/* 统一丝带感页头 */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b bg-[var(--bg-surface)]/92 px-5 py-2.5 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--accent-soft)] text-[var(--accent-ink)]">
            <Users className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-[15px] font-bold tracking-tight">组织架构与成员</h1>
            <p className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
              {formatCount(TOTAL_MEMBERS)} 位成员 · 每人独立挂载多智能体与模型
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-full border bg-[var(--bg-subtle)]/75 p-0.5">
          {[
            { id: "directory" as const, label: "部门与名单", icon: Users },
            { id: "chart" as const, label: "汇报架构图", icon: Network },
            { id: "contacts" as const, label: `申请 (${pendingReqCount})`, icon: UserPlus },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={cn(
                  "relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors",
                  active ? "text-[var(--ink)]" : "text-[var(--ink-muted)] hover:text-[var(--ink)]",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="org-tab-pill"
                    transition={{ type: "spring", stiffness: 440, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[var(--bg-surface)] shadow-xs"
                  />
                )}
                <Icon className="relative z-[1] h-3.5 w-3.5" />
                <span className="relative z-[1]">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {tab === "chart" && (
        <div className="relative flex-1 min-h-0">
          <ReactFlow
            nodes={orgGraph.nodes}
            edges={orgGraph.edges}
            nodeTypes={ORG_NODE_TYPES}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={22} size={1.2} color="color-mix(in srgb, var(--ink) 11%, transparent)" />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
      )}

      {tab === "directory" && (
        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* 左列：部门树 + 部门分布快照（彻底消灭左侧大片留白） */}
          <aside className="hidden md:flex w-[264px] shrink-0 flex-col justify-between border-r bg-[var(--bg-surface)]">
            <div className="flex min-h-0 flex-1 flex-col p-3">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-[11.5px] font-semibold text-[var(--ink-2)]">部门目录</span>
                {deptFilter !== "all" && (
                  <button
                    onClick={() => setDeptFilter("all")}
                    className="text-[11px] font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    看全部
                  </button>
                )}
              </div>
              <div className="min-h-0 flex-1 overflow-hidden">
                <Tree<OrgTreeNode>
                  initialData={ORG_TREE_DATA}
                  openByDefault
                  width={240}
                  height={340}
                  indent={14}
                  rowHeight={34}
                  onSelect={(nodes) => {
                    const first = nodes[0];
                    setDeptFilter(first ? first.id : "all");
                  }}
                >
                  {({ node, style }) => (
                    <div
                      style={style}
                      className={cn(
                        "flex cursor-pointer items-center justify-between rounded-lg px-2 text-[12.5px] transition-colors",
                        deptFilter === node.id
                          ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent-ink)]"
                          : "hover:bg-[var(--bg-subtle)]",
                      )}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        {node.isInternal ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              node.toggle();
                            }}
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded hover:bg-black/5"
                            aria-label={node.isOpen ? "收起部门" : "展开部门"}
                          >
                            <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", node.isOpen && "rotate-90")} />
                          </button>
                        ) : (
                          <Building2 className="h-3.5 w-3.5 shrink-0 opacity-60" />
                        )}
                        <span className="truncate">{node.data.name}</span>
                      </span>
                      <span className="shrink-0 text-[10.5px] text-[var(--ink-muted)] tabular-nums">
                        {formatCount(node.data.count)}
                      </span>
                    </div>
                  )}
                </Tree>
              </div>
            </div>

            {/* 底部结构分布与快捷筛选 */}
            <div className="space-y-3 border-t p-3.5">
              <div className="rounded-[14px] border bg-[var(--bg-elevated)] p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--ink-2)]">部门人数占比</span>
                  <span className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">{formatCount(TOTAL_MEMBERS)}</span>
                </div>
                <div className="space-y-2">
                  {DEPT_STATS.map((d) => {
                    const pct = Math.round((d.count / TOTAL_MEMBERS) * 100);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDeptFilter(deptFilter === d.id ? "all" : d.id)}
                        className="block w-full text-left group"
                      >
                        <div className="mb-1 flex items-center justify-between text-[11px]">
                          <span className="truncate text-[var(--ink-2)] group-hover:text-[var(--ink)]">{d.name}</span>
                          <span className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">{pct}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: d.color }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: "全部" },
                  { id: "owner", label: "所有者" },
                  { id: "admin", label: "管理员" },
                  { id: "guest", label: "访客" },
                ].map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRoleFilter(r.id)}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                      roleFilter === r.id
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                        : "bg-[var(--bg-elevated)] text-[var(--ink-2)] hover:border-[var(--line-strong)]",
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* 中列：KPI 摘要 + 卡片网格（默认）/ 紧凑名录 */}
          <section className="flex flex-1 min-w-0 flex-col bg-[var(--bg-canvas)]">
            {/* 紧凑 KPI 彩条 */}
            <div className="grid shrink-0 grid-cols-2 gap-2.5 border-b bg-[var(--bg-surface)]/75 px-4 py-3 sm:grid-cols-4">
              {[
                { label: "当前筛选", value: formatCount(memberCount), hint: "悬停即预览", color: "#2563eb" },
                { label: "组织部门", value: "6 个", hint: "三级树形结构", color: "#4f6ef7" },
                { label: "挂载智能体", value: formatCount(TOTAL_MEMBERS * 2), hint: "独立隔离节点", color: "#d96b43" },
                { label: "待处理申请", value: `${pendingReqCount}`, hint: "点击右上处理", color: "#0d9488" },
              ].map((s) => (
                <div
                  key={s.label}
                  className="flex items-center justify-between gap-2 rounded-[12px] border bg-[var(--bg-elevated)] px-3.5 py-2"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] text-[var(--ink-muted)]">{s.label}</div>
                    <div className="text-[17px] font-bold tracking-tight tabular-nums">{s.value}</div>
                  </div>
                  <span
                    style={{ backgroundColor: `${s.color}20`, color: s.color }}
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 hidden sm:inline"
                  >
                    {s.hint}
                  </span>
                </div>
              ))}
            </div>

            {/* 工具栏 */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 px-4 py-2.5">
              <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[220px]">
                <div className="flex w-64 max-w-full items-center gap-2 rounded-full border bg-[var(--bg-surface)] px-3 py-1.5 focus-within:border-[var(--accent)]">
                  <Search className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="搜姓名、邮箱或部门…"
                    className="w-full bg-transparent text-[12px] outline-none"
                  />
                </div>
                <Select
                  value={roleFilter}
                  onValueChange={setRoleFilter}
                  size="sm"
                  ariaLabel="按角色筛选"
                  className="min-w-[116px]"
                  options={[
                    { value: "all", label: "全部角色" },
                    { value: "owner", label: "所有者" },
                    { value: "admin", label: "管理员" },
                    { value: "member", label: "正式成员" },
                    { value: "guest", label: "外部访客" },
                  ]}
                />
              </div>

              <div className="flex items-center gap-2">
                {selectedCount > 0 && (
                  <button
                    onClick={() => {
                      toast(`已向 ${selectedCount} 位成员发送协作邀请（演示）`);
                      setSelected({});
                    }}
                    className="rounded-full bg-[var(--accent)] px-3 py-1 text-[11.5px] font-semibold text-white"
                  >
                    批量邀请 ({selectedCount})
                  </button>
                )}

                <div className="flex items-center rounded-full border bg-[var(--bg-surface)] p-0.5">
                  {[
                    { id: "grid" as const, label: "卡片", icon: LayoutGrid },
                    { id: "list" as const, label: "名录", icon: List },
                  ].map((v) => {
                    const Icon = v.icon;
                    const active = viewMode === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setViewMode(v.id)}
                        className={cn(
                          "relative flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors",
                          active ? "text-[var(--ink)]" : "text-[var(--ink-muted)] hover:text-[var(--ink)]",
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="org-view-pill"
                            transition={{ type: "spring", stiffness: 460, damping: 36 }}
                            className="absolute inset-0 rounded-full bg-[var(--accent-soft)]"
                          />
                        )}
                        <Icon className="relative z-[1] h-3.5 w-3.5" />
                        <span className="relative z-[1]">{v.label}</span>
                      </button>
                    );
                  })}
                </div>

                {!inspectorOpen && (
                  <button
                    type="button"
                    onClick={() => setInspectorOpen(true)}
                    className="rounded-full border bg-[var(--bg-surface)] px-2.5 py-1 text-[11.5px] font-medium hover:border-[var(--accent)]"
                  >
                    展开详情
                  </button>
                )}
              </div>
            </div>

            {/* 虚拟滚动主体：默认 Bento 卡片网格 / 切换紧凑名录 */}
            <div ref={scrollerRef} className="flex-1 overflow-y-auto px-4 pb-4">
              <div style={{ height: `${virtualizer.getTotalSize()}px`, position: "relative" }}>
                {virtualizer.getVirtualItems().map((vRow) => {
                  if (viewMode === "grid") {
                    const startIdx = vRow.index * cols;
                    const endIdx = Math.min(memberCount, startIdx + cols);
                    const rowMembers: MemberItem[] = [];
                    for (let p = startIdx; p < endIdx; p++) rowMembers.push(getVisibleMember(p));
                    return (
                      <div
                        key={vRow.key}
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          width: "100%",
                          transform: `translateY(${vRow.start}px)`,
                          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                          contain: "layout style paint",
                        }}
                        className="grid gap-2.5 pb-2.5"
                      >
                        {rowMembers.map((m) => {
                          const checked = Boolean(selected[m.id]);
                          const isActive = activeMember.id === m.id && inspectorOpen;
                          const r = MODEL_RIBBONS[m.models[0] ?? "claude"];
                          return (
                            <div
                              key={m.id}
                              onMouseEnter={() => schedulePreviewMember(m.id)}
                              onMouseLeave={cancelPreviewMember}
                              onClick={() => {
                                setActiveMemberId(m.id);
                                setInspectorOpen(true);
                              }}
                              style={{
                                borderColor: isActive ? r.accent : undefined,
                              }}
                              className={cn(
                                "group relative flex h-[132px] cursor-pointer flex-col justify-between overflow-hidden rounded-[16px] border bg-[var(--bg-surface)] p-3.5 transition-colors hover:border-[var(--line-strong)]",
                                isActive && "bg-[var(--bg-elevated)]",
                              )}
                            >
                              {/* 顶部微细丝带条 */}
                              <div
                                style={{ background: `linear-gradient(90deg, ${r.from}, ${r.to})` }}
                                className={cn("absolute inset-x-0 top-0 h-[2px] transition-opacity", isActive ? "opacity-100" : "opacity-40 group-hover:opacity-85")}
                              />

                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <MemberWithAgentsAvatar
                                    initials={m.initials}
                                    hue={m.hue}
                                    modelBrand={m.models[0]}
                                    size={36}
                                  />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <span className="truncate text-[13px] font-bold">{m.name}</span>
                                      {m.id === CURRENT_USER_ID && (
                                        <span className="rounded bg-[var(--accent-soft)] px-1 text-[9.5px] font-semibold text-[var(--accent-ink)]">
                                          我
                                        </span>
                                      )}
                                    </div>
                                    <div className="truncate text-[11px] text-[var(--ink-muted)]">{m.role}</div>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelected((s) => ({ ...s, [m.id]: !checked }));
                                  }}
                                  className={cn(
                                    "flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-opacity",
                                    checked
                                      ? "border-[var(--accent)] bg-[var(--accent)] text-white opacity-100"
                                      : "border-[var(--line-strong)] opacity-0 group-hover:opacity-100",
                                  )}
                                  aria-label="选择成员"
                                >
                                  {checked && <Check className="h-3 w-3" />}
                                </button>
                              </div>

                              <div className="flex items-center justify-between gap-2 border-t border-[var(--line)]/60 pt-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="flex items-center -space-x-1">
                                    {m.models.slice(0, 3).map((b) => (
                                      <span
                                        key={b}
                                        className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--bg-surface)] bg-[var(--bg-elevated)]"
                                      >
                                        <AgentIcon brand={b} size={11} />
                                      </span>
                                    ))}
                                  </div>
                                  <span className="truncate text-[10.5px] text-[var(--ink-muted)] tabular-nums">
                                    {m.agentCount} 个智能体 · {m.dept}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toast(`已打开与「${m.name}」的私聊`);
                                    navigate("/app/chat");
                                  }}
                                  className="shrink-0 rounded-full border bg-[var(--bg-elevated)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--ink-2)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
                                >
                                  私聊
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  }

                  const m = getVisibleMember(vRow.index);
                  const isActive = activeMember.id === m.id && inspectorOpen;
                  const checked = Boolean(selected[m.id]);
                  return (
                    <div
                      key={m.id}
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: "100%",
                        height: "48px",
                        transform: `translateY(${vRow.start}px)`,
                        contain: "layout style paint",
                      }}
                      onMouseEnter={() => schedulePreviewMember(m.id)}
                      onMouseLeave={cancelPreviewMember}
                      onClick={() => {
                        setActiveMemberId(m.id);
                        setInspectorOpen(true);
                      }}
                      className={cn(
                        "mb-1 flex cursor-pointer items-center justify-between gap-3 rounded-[11px] border px-3 text-[12.5px] transition-colors",
                        isActive
                          ? "border-[var(--accent)]/45 bg-[var(--accent-soft)]/50"
                          : "border-transparent bg-[var(--bg-surface)] hover:border-[var(--line)]",
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelected((s) => ({ ...s, [m.id]: !checked }));
                          }}
                          className={cn(
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                            checked ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--line-strong)]",
                          )}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </button>
                        <MemberWithAgentsAvatar initials={m.initials} hue={m.hue} modelBrand={m.models[0]} size={28} />
                        <span className="truncate font-semibold">{m.name}</span>
                        <span className="truncate text-[11px] text-[var(--ink-muted)] hidden sm:inline">{m.dept} · {m.role}</span>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="hidden md:flex items-center -space-x-1">
                          {m.models.slice(0, 3).map((b) => (
                            <span key={b} className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--bg-surface)] bg-[var(--bg-elevated)]">
                              <AgentIcon brand={b} size={11} />
                            </span>
                          ))}
                        </div>
                        <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">{m.agentCount} 个</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 右列：极简无套娃成员检查器（悬停卡片零点击即时切换） */}
          {inspectorOpen && (
            <aside className="hidden lg:flex w-[308px] shrink-0 flex-col border-l border-[var(--line)]/65 bg-[var(--bg-surface)]/75 backdrop-blur-sm">
              {/* 顶部 2.5px 丝带 + 纯净个人资料头 */}
              <div
                style={{ background: `linear-gradient(90deg, ${activeRibbon.from}, ${activeRibbon.to})` }}
                className="h-[2.5px] shrink-0"
              />
              <div className="relative px-5 pb-5 pt-5">
                <button
                  type="button"
                  onClick={() => setInspectorOpen(false)}
                  className="absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
                  title="收起详情"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <div className="flex flex-col items-start gap-3 pr-6">
                  <MemberWithAgentsAvatar
                    initials={activeMember.initials}
                    hue={activeMember.hue}
                    modelBrand={activeMember.models[0]}
                    size={52}
                  />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[17px] font-bold tracking-tight">{activeMember.name}</span>
                      {activeMember.id === CURRENT_USER_ID && (
                        <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-ink)]">
                          本人
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[12px] text-[var(--ink-2)]">
                      {activeMember.dept} · {activeMember.role}
                    </div>
                    <div className="truncate font-mono text-[11px] text-[var(--ink-muted)]">
                      {activeMember.email}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    onClick={() => {
                      toast(`已打开与「${activeMember.name}」的专属私聊`);
                      navigate("/app/chat");
                    }}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] py-2 text-[12px] font-semibold text-[var(--ink-on-accent)] transition-opacity hover:opacity-92"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    私聊
                  </button>
                  <button
                    onClick={() => navigate("/app/canvas")}
                    className="flex items-center justify-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-4 py-2 text-[12px] font-medium text-[var(--ink)] transition-colors hover:bg-[var(--line)]"
                  >
                    <Workflow className="h-3.5 w-3.5 text-[var(--signal)]" />
                    协作图
                  </button>
                </div>
              </div>

              {/* 极简 hairline 指标行（消灭套娃小方块） */}
              <div className="grid grid-cols-2 divide-x divide-[var(--line)]/70 border-y border-[var(--line)]/70 py-3 px-5">
                <div className="pr-3">
                  <div className="text-[10.5px] text-[var(--ink-muted)]">挂载智能体</div>
                  <div className="mt-0.5 text-[18px] font-bold tracking-tight tabular-nums">{activeMember.agentCount}</div>
                </div>
                <div className="pl-4">
                  <div className="text-[10.5px] text-[var(--ink-muted)]">参与会话</div>
                  <div className="mt-0.5 text-[18px] font-bold tracking-tight tabular-nums">{activeMember.conversationsCount}</div>
                </div>
              </div>

              {/* 极简无框智能体列表 */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[var(--ink-muted)]">智能体与模型</span>
                  <span className="text-[var(--ink-muted)]">
                    {activeMember.id === CURRENT_USER_ID ? "本人可切换" : "仅查看"}
                  </span>
                </div>
                <div className="divide-y divide-[var(--line)]/60">
                  {activeMemberAgents.map((ag) => {
                    const isOwner = activeMember.id === CURRENT_USER_ID;
                    const currentModelId = isOwner ? (myModels[ag.id] ?? ag.currentModelId) : ag.currentModelId;
                    const model = getModelOption(currentModelId);
                    return (
                      <div key={ag.id} className="space-y-2 py-3 first:pt-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate font-mono text-[12px] font-semibold">@{ag.handle}</span>
                              {config.devMode && <ProtocolTag protocol={ag.protocol} />}
                            </div>
                            <div className="truncate text-[11px] text-[var(--ink-muted)]">{ag.role}</div>
                          </div>
                          {!isOwner && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--ink-2)]">
                              <Lock className="h-2.5 w-2.5" />
                              <AgentIcon brand={model.brand} size={11} />
                              {model.label}
                            </span>
                          )}
                        </div>
                        {isOwner && (
                          <Select
                            value={currentModelId}
                            onValueChange={(val) => {
                              setMyModels((prev) => ({ ...prev, [ag.id]: val }));
                              toast(`已将 @${ag.handle} 切换为 ${getModelOption(val).label}`);
                            }}
                            size="sm"
                            ariaLabel={`切换 @${ag.handle} 模型`}
                            options={MODEL_CATALOG.map((m) => ({ value: m.id, label: m.label }))}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </aside>
          )}
        </div>
      )}

      {tab === "contacts" && (
        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[14.5px] font-bold">待处理协作与接入申请</h2>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-ink)] tabular-nums">
                  {pendingReqCount} 项待审
                </span>
              </div>

              {requests.map((r) => (
                <div
                  key={r.id}
                  className="relative overflow-hidden rounded-[18px] border bg-[var(--bg-surface)] p-5 shadow-xs"
                >
                  <AgentSilkRibbon idSuffix={`req-${r.id}`} ribbon={MODEL_RIBBONS[r.brand]} subtle />
                  <div className="relative z-[1] flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <MemberWithAgentsAvatar initials={r.initial} hue={r.hue} modelBrand={r.brand} size={40} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[14px] font-bold">{r.name}</span>
                          <span className="text-[11px] text-[var(--ink-muted)]">{r.time}</span>
                        </div>
                        <div className="text-[11.5px] text-[var(--ink-muted)]">{r.dept}</div>
                        <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--ink-2)]">{r.note}</p>
                      </div>
                    </div>

                    {r.handled ? (
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-[12px] font-semibold",
                          r.handled === "approved"
                            ? "bg-[var(--signal-soft)] text-[var(--signal-ink)]"
                            : "bg-[var(--bg-subtle)] text-[var(--ink-muted)]",
                        )}
                      >
                        {r.handled === "approved" ? "已同意加入" : "已忽略"}
                      </span>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setRequests((prev) => prev.map((x) => (x.id === r.id ? { ...x, handled: "declined" } : x)));
                            toast(`已忽略「${r.name}」的申请`);
                          }}
                          className="rounded-full border bg-[var(--bg-elevated)] px-3.5 py-1.5 text-[12px] font-medium hover:bg-[var(--bg-subtle)]"
                        >
                          忽略
                        </button>
                        <button
                          onClick={() => {
                            setRequests((prev) => prev.map((x) => (x.id === r.id ? { ...x, handled: "approved" } : x)));
                            toast(`已通过「${r.name}」的申请`);
                          }}
                          className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-[12px] font-semibold text-white hover:opacity-92"
                        >
                          同意加入
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* 右侧：邀请链接与加入策略卡片 */}
            <div className="space-y-4">
              <div className="rounded-[18px] border bg-[var(--bg-surface)] p-5 space-y-3" data-trust-zone>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4.5 w-4.5 text-[var(--signal)]" />
                  <h3 className="text-[14px] font-bold">团队受邀加入策略</h3>
                </div>
                <p className="text-[12.5px] leading-relaxed text-[var(--ink-2)]">
                  外部顾问仅限访客空间与指定协作室，不可修改他人智能体模型，默认无法解锁加密资料。
                </p>
                <div className="flex items-center gap-2 rounded-[10px] border bg-[var(--bg-code)] px-3 py-2">
                  <span className="flex-1 truncate font-mono text-[11.5px]">axiqra.team/invite/star-2026</span>
                  <button
                    onClick={async () => {
                      await copyToClipboard(`${window.location.origin}/register?invite=star-2026`);
                      toast("已复制邀请链接");
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border px-2.5 py-0.5 text-[11px] font-medium"
                  >
                    <Copy className="h-3 w-3" />
                    复制
                  </button>
                </div>
              </div>

              <div className="rounded-[18px] border bg-[var(--bg-surface)] p-5 space-y-2.5">
                <h3 className="text-[13.5px] font-bold">近期已审批</h3>
                {[
                  { name: "沈语桐", role: "产品设计部", result: "已通过 · 昨天" },
                  { name: "陆星辰", role: "交付与运维（外部）", result: "访客只读 · 2 天前" },
                ].map((h) => (
                  <div key={h.name} className="flex items-center justify-between rounded-[11px] border bg-[var(--bg-elevated)] px-3 py-2 text-[12px]">
                    <div>
                      <div className="font-semibold">{h.name}</div>
                      <div className="text-[11px] text-[var(--ink-muted)]">{h.role}</div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--signal-ink)]">
                      {h.result}
                      <ArrowRight className="h-3 w-3 opacity-60" />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
