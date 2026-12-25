import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
} from "@xyflow/react";
import dagre from "@dagrejs/dagre";
import { AnimatePresence, motion } from "motion/react";
import {
  Bot,
  Check,
  ChevronDown,
  LayoutGrid,
  Network,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { LiveChatDock } from "@/components/canvas/LiveChatDock";
import {
  NodeInspector,
  type InspectorTraceEvent,
} from "@/components/canvas/NodeInspector";
import {
  ORB_NODE_HEIGHT,
  ORB_NODE_WIDTH,
  SwarmOrbNode,
  type SwarmOrbNodeData,
} from "@/components/canvas/SwarmOrbNode";
import {
  ForwardEdge,
  LoopbackEdge,
  type WorkflowEdgeData,
} from "@/components/canvas/WorkflowEdges";
import {
  NODE_HEIGHT,
  NODE_WIDTH,
  OrchestratorNodeCard,
  type OrchestratorNodeData,
  type OrchestratorStatus,
  type OrchestratorTask,
} from "@/components/canvas/WorkflowNodes";
import {
  getNodeRibbon,
  type LiveRoomMessage,
} from "@/components/canvas/agentBrandTheme";
import {
  SWARM_RUN_SPEC,
  type WorkflowRunSpec,
} from "@/components/canvas/swarmPresets";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const STEP_PRESETS: Record<
  "agent" | "review" | "gate",
  {
    title: string;
    handle: string;
    toolTag: string;
    ownerName: string;
    ownerInitial: string;
    ownerHue: string;
    usedModel?: { id: string; brand: "claude" | "openai" | "gemini" | "deepseek"; label: string };
    detail: string;
  }
> = {
  agent: {
    title: "代码补全与修复",
    handle: "@lin-runner",
    toolTag: "wt/fix",
    ownerName: "林知遥",
    ownerInitial: "林",
    ownerHue: "#2563eb",
    usedModel: { id: "gpt-5-codex", brand: "openai", label: "GPT-5 Codex" },
    detail: "由执行智能体认领任务并在独立工作区完成改动。",
  },
  review: {
    title: "自动回归评审",
    handle: "@su-review",
    toolTag: "verify",
    ownerName: "苏清禾",
    ownerInitial: "苏",
    ownerHue: "#7c3aed",
    usedModel: { id: "deepseek-r1", brand: "deepseek", label: "DeepSeek R1" },
    detail: "核对边界条件；若未通过则自动触发回环打回重修。",
  },
  gate: {
    title: "人工放行确认",
    handle: "@owner-gate",
    toolTag: "gate",
    ownerName: "陈明轩",
    ownerInitial: "陈",
    ownerHue: "#059669",
    detail: "关键变更前暂停等待人工确认，支持通过或驳回重跑。",
  },
};

const INITIAL_RUNS: WorkflowRunSpec[] = [
  SWARM_RUN_SPEC,
  {
    id: "run-preview",
    name: "发版自动编排（含回环）",
    room: "发版前双内核联调室",
    defaultView: "card",
    tasks: [
      {
        id: "t-0",
        title: "群聊指令触发",
        kind: "trigger",
        status: "done",
        dependsOn: [],
        agentHandle: "@room-router",
        ownerName: "林知遥",
        ownerInitial: "林",
        ownerHue: "#2563eb",
        toolTag: "dispatch",
        duration: "0.2s",
        attempt: 1,
        detail: "来自协作室拍板：自动拆解并派发至空闲智能体节点。",
        progressSteps: [
          { label: "解析群聊指令与上下文", state: "done" },
          { label: "匹配空闲智能体节点池", state: "done" },
          { label: "扇出并行任务并启动租约", state: "done" },
        ],
        messages: [
          {
            id: "m0-1",
            senderHandle: "林知遥",
            senderName: "林知遥",
            senderInitial: "林",
            senderHue: "#2563eb",
            time: "14:18",
            text: "核对临时外链 72h 过期上限，补齐提示文案并自动回归校验。",
            tag: "指令",
          },
        ],
      },
      {
        id: "t-1",
        title: "核对 72h 过期与改文案",
        kind: "agent",
        status: "done",
        dependsOn: ["t-0"],
        agentHandle: "@lin-dev",
        ownerName: "林知遥",
        ownerInitial: "林",
        ownerHue: "#2563eb",
        usedModel: { id: "claude-opus", brand: "claude", label: "Claude Opus" },
        toolTag: "wt/preview",
        duration: "4.8s",
        leaseSec: 900,
        attempt: 2,
        maxAttempts: 3,
        detail: "确认默认 TTL=72h、上限 720h，并提交文案与提示条差异。",
        progressSteps: [
          { label: "核查 DefaultPreviewTTL / MaxPreviewTTL", state: "done" },
          { label: "按反馈补齐本地时区过期文案", state: "done" },
          { label: "提交 preview/banner.tsx (+5 -3)", state: "done" },
        ],
        messages: [
          {
            id: "m1-1",
            senderHandle: "@su-review",
            senderName: "苏清禾",
            senderInitial: "苏",
            senderHue: "#7c3aed",
            brand: "deepseek",
            time: "14:18",
            text: "首轮评审未通过：已吊销链接文案缺本地时区提示，请补全。",
            tag: "回环",
          },
        ],
      },
      {
        id: "t-2",
        title: "检索旧规范冲突",
        kind: "agent",
        status: "done",
        dependsOn: ["t-0"],
        agentHandle: "@chen-kb",
        ownerName: "陈明轩",
        ownerInitial: "陈",
        ownerHue: "#059669",
        usedModel: { id: "gemini-25-pro", brand: "gemini", label: "Gemini 2.5 Pro" },
        toolTag: "kb_search",
        duration: "1.9s",
        attempt: 1,
        detail: "扫描关联文档，发现《临时分享规范》仍标注旧上限 7 天。",
        messages: [
          {
            id: "m2-1",
            senderHandle: "@chen-kb",
            senderName: "陈明轩",
            senderInitial: "陈",
            senderHue: "#059669",
            brand: "gemini",
            time: "14:18",
            text: "命中冲突：《临时分享规范》仍写旧上限 7 天，建议同步修订。",
            tag: "产物",
          },
        ],
      },
      {
        id: "t-3",
        title: "独立分支回归评审",
        kind: "review",
        status: "claimed",
        dependsOn: ["t-1", "t-2"],
        agentHandle: "@su-review",
        ownerName: "苏清禾",
        ownerInitial: "苏",
        ownerHue: "#7c3aed",
        usedModel: { id: "deepseek-r1", brand: "deepseek", label: "DeepSeek R1" },
        toolTag: "go test",
        duration: "6.4s",
        activity: "复检 404 边界…",
        leaseSec: 640,
        attempt: 2,
        maxAttempts: 3,
        detail: "执行过期/只读/吊销测试；失败自动往回调用 @lin-dev 返工。",
        progressSteps: [
          { label: "检出 wt/test-smoke 独立工作树", state: "done" },
          { label: "复检时区与已吊销链接边界用例", state: "active" },
          { label: "产出放行报告并解锁确认门", state: "pending" },
        ],
        messages: [
          {
            id: "m3-2",
            senderHandle: "@su-review",
            senderName: "苏清禾",
            senderInitial: "苏",
            senderHue: "#7c3aed",
            brand: "deepseek",
            time: "14:20",
            text: "正在执行 TestPreviewLink_RevokedReturns404 与时区格式化校验…",
          },
        ],
      },
      {
        id: "t-4",
        title: "边界确认门",
        kind: "gate",
        status: "open",
        dependsOn: ["t-3"],
        agentHandle: "@su-gate",
        ownerName: "苏清禾",
        ownerInitial: "苏",
        ownerHue: "#7c3aed",
        toolTag: "approval",
        activity: "等待拍板放行",
        attempt: 1,
        detail: "人工核验时区与已吊销链接文案；通过后归档，驳回则回退重跑。",
        messages: [],
        gateOptions: ["采纳并继续归档", "驳回并要求重跑", "仅保留草稿"],
      },
      {
        id: "t-5",
        title: "沉淀《发版手册 v24》",
        kind: "archive",
        status: "blocked",
        dependsOn: ["t-4"],
        agentHandle: "@chen-kb",
        ownerName: "陈明轩",
        ownerInitial: "陈",
        ownerHue: "#059669",
        usedModel: { id: "gemini-25-pro", brand: "gemini", label: "Gemini 2.5 Pro" },
        toolTag: "kb_write",
        attempt: 0,
        detail: "自动写入文档新版本并生成 72h 只读预览链接。",
        messages: [],
      },
    ],
    loops: [
      {
        id: "loop-review-dev",
        source: "t-3",
        target: "t-1",
        label: "打回重修 · 1/3",
        reason: "首轮评审发现已吊销链接缺本地时区提示，已自动回调 @lin-dev 修补。",
      },
      {
        id: "loop-gate-review",
        source: "t-4",
        target: "t-3",
        label: "驳回重跑",
        reason: "若人工确认门驳回，则重新触发独立分支回归校验。",
      },
    ],
    traces: [
      { id: "tr-1", time: "14:18:02", actor: "@room-router", summary: "收到协作室指令，扇出 2 个并行智能体", tone: "info" },
      { id: "tr-2", time: "14:18:09", actor: "@chen-kb", summary: "检索命中 3 篇关联规范（1.9s）", tone: "done" },
      { id: "tr-3", time: "14:18:14", actor: "@su-review", summary: "首轮校验未通过 → 触发回环打回 @lin-dev", tone: "warn" },
    ],
    roomMessages: [
      {
        id: "rm-1",
        senderName: "林知遥",
        senderInitial: "林",
        senderHue: "#2563eb",
        isSelf: true,
        time: "14:18",
        text: "核对临时外链 72h 过期上限，补齐提示文案并自动回归校验。",
      },
      {
        id: "rm-2",
        senderName: "苏清禾",
        senderInitial: "苏",
        senderHue: "#7c3aed",
        agentHandle: "@su-review",
        brand: "deepseek",
        time: "14:20",
        text: "第 2 轮测试已启动，正在复检时区格式化与吊销后 404 边界…",
      },
    ],
  },
  {
    id: "run-obsidian",
    name: "Obsidian 迁移验收",
    room: "Obsidian 笔记迁移工作群",
    defaultView: "tree",
    tasks: [
      {
        id: "o-1",
        title: "解析 ZIP 与附件",
        kind: "trigger",
        status: "done",
        dependsOn: [],
        agentHandle: "@chen-kb",
        ownerName: "陈明轩",
        ownerInitial: "陈",
        ownerHue: "#059669",
        usedModel: { id: "gemini-25-pro", brand: "gemini", label: "Gemini 2.5 Pro" },
        toolTag: "ingest",
        duration: "3.1s",
        attempt: 1,
        detail: "解包 342 篇文档与 18 张附件图。",
        messages: [],
      },
      {
        id: "o-2",
        title: "双向链接补全",
        kind: "agent",
        status: "done",
        dependsOn: ["o-1"],
        agentHandle: "@shen-docs",
        ownerName: "沈语桐",
        ownerInitial: "沈",
        ownerHue: "#0e7490",
        usedModel: { id: "claude-sonnet", brand: "claude", label: "Claude Sonnet" },
        toolTag: "wikilink",
        duration: "5.2s",
        attempt: 2,
        maxAttempts: 3,
        detail: "成功匹配 338/342 条链接，其余 4 条等待二次校验。",
        messages: [],
      },
      {
        id: "o-3",
        title: "断链扫描与复核",
        kind: "review",
        status: "claimed",
        dependsOn: ["o-2"],
        agentHandle: "@su-review",
        ownerName: "苏清禾",
        ownerInitial: "苏",
        ownerHue: "#7c3aed",
        usedModel: { id: "deepseek-r1", brand: "deepseek", label: "DeepSeek R1" },
        toolTag: "link_lint",
        duration: "2.4s",
        activity: "扫 342 篇双链…",
        attempt: 1,
        maxAttempts: 3,
        detail: "存在断链时自动回调 @shen-docs 补全。",
        messages: [],
      },
      {
        id: "o-4",
        title: "归档迁移报告",
        kind: "archive",
        status: "blocked",
        dependsOn: ["o-3"],
        agentHandle: "@lin-dev",
        ownerName: "林知遥",
        ownerInitial: "林",
        ownerHue: "#2563eb",
        usedModel: { id: "gpt-5-codex", brand: "openai", label: "GPT-5 Codex" },
        toolTag: "kb_write",
        attempt: 0,
        detail: "自动生成《Obsidian 笔记迁移报告》。",
        messages: [],
      },
    ],
    loops: [
      {
        id: "loop-obs-link",
        source: "o-3",
        target: "o-2",
        label: "断链返工 · 1/3",
        reason: "检出 4 条失效相对链接，回调文档智能体补齐映射。",
      },
    ],
    traces: [
      { id: "ot-1", time: "11:14:10", actor: "@chen-kb", summary: "导入 ZIP 包完成（342 篇）", tone: "done" },
    ],
    roomMessages: [
      {
        id: "orm-1",
        senderName: "苏清禾",
        senderInitial: "苏",
        senderHue: "#7c3aed",
        agentHandle: "@su-review",
        brand: "deepseek",
        time: "11:15",
        text: "正在进行第二轮全库断链扫描…",
      },
    ],
  },
];

const NODE_TYPES = {
  orchestrator: OrchestratorNodeCard,
  orb: SwarmOrbNode,
};
const EDGE_TYPES = { forward: ForwardEdge, loopback: LoopbackEdge };

function layoutGraph(
  nodes: Node[],
  forwardEdges: Edge<WorkflowEdgeData>[],
  mode: "tree" | "card",
) {
  const isTree = mode === "tree";
  const nw = isTree ? ORB_NODE_WIDTH : NODE_WIDTH;
  const nh = isTree ? ORB_NODE_HEIGHT : NODE_HEIGHT;
  const g = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
  g.setGraph({
    rankdir: isTree ? "TB" : "LR",
    ranksep: isTree ? 70 : 108,
    nodesep: isTree ? 26 : 20,
    marginx: 28,
    marginy: 48,
  });
  nodes.forEach((n) => g.setNode(n.id, { width: nw, height: nh }));
  forwardEdges.forEach((e) => g.setEdge(e.source, e.target));
  dagre.layout(g);
  return nodes.map((n) => {
    const p = g.node(n.id);
    return { ...n, position: { x: p.x - nw / 2, y: p.y - nh / 2 } };
  });
}

function CanvasInner({ embedded = false }: { embedded?: boolean }) {
  const { toast } = useTheme();
  const { fitView } = useReactFlow();
  const [runs, setRuns] = useState<WorkflowRunSpec[]>(INITIAL_RUNS);
  const [activeRunId, setActiveRunId] = useState<string>(INITIAL_RUNS[0].id);
  const [viewLayout, setViewLayout] = useState<"tree" | "card">("tree");
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(!embedded);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [selectedTaskId, setSelectedTaskId] = useState<string>(INITIAL_RUNS[0].tasks[0].id);
  const [selectedLoopId, setSelectedLoopId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<"activity" | "config" | "trace">("activity");
  const [playing, setPlaying] = useState(false);
  const playTimerRef = useRef<number | null>(null);

  const activeRun = runs.find((r) => r.id === activeRunId) ?? runs[0];
  const selectedTask = activeRun.tasks.find((t) => t.id === selectedTaskId) ?? activeRun.tasks[0];
  const selectedLoop = selectedLoopId
    ? activeRun.loops.find((l) => l.id === selectedLoopId) ?? null
    : null;

  const stopPlayback = useCallback(() => {
    if (playTimerRef.current !== null) {
      window.clearTimeout(playTimerRef.current);
      playTimerRef.current = null;
    }
    setPlaying(false);
  }, []);

  useEffect(() => stopPlayback, [stopPlayback]);

  const toggleCollapse = useCallback(
    (taskId: string) => {
      setCollapsedIds((prev) => {
        const next = new Set(prev);
        if (next.has(taskId)) next.delete(taskId);
        else next.add(taskId);
        return next;
      });
      window.setTimeout(() => fitView({ padding: 0.16, duration: 240 }), 40);
    },
    [fitView],
  );

  // 计算蜂群树模式下被折叠隐藏的子节点集合（仅在所有父级均被隐藏时隐藏，保留汇聚节点如人工放行）
  const { visibleTasks, childCountMap, hiddenCountMap } = useMemo(() => {
    const childrenMap = new Map<string, string[]>();
    for (const t of activeRun.tasks) {
      for (const dep of t.dependsOn) {
        const arr = childrenMap.get(dep) ?? [];
        arr.push(t.id);
        childrenMap.set(dep, arr);
      }
    }
    // 仅统计独占子节点（多分支汇聚节点不挂在单个叶节点下方折叠），去掉叶节点多余的 - 按钮
    const childCounts = new Map<string, number>();
    childrenMap.forEach((arr, k) => {
      const exclusive = arr.filter((cid) => {
        const ct = activeRun.tasks.find((x) => x.id === cid);
        return ct ? ct.dependsOn.length === 1 : false;
      });
      childCounts.set(k, exclusive.length);
    });

    if (viewLayout !== "tree" || collapsedIds.size === 0) {
      return { visibleTasks: activeRun.tasks, childCountMap: childCounts, hiddenCountMap: new Map<string, number>() };
    }

    const hidden = new Set<string>();
    const hiddenCounts = new Map<string, number>();

    const collectExclusive = (rootId: string): number => {
      const queue = [...(childrenMap.get(rootId) ?? [])];
      let cnt = 0;
      while (queue.length > 0) {
        const cid = queue.shift()!;
        if (hidden.has(cid)) continue;
        const ct = activeRun.tasks.find((x) => x.id === cid);
        // 汇聚节点（如多条分支汇入的人工放行门）不跟着单个分组消失
        if (ct && ct.dependsOn.length > 1) continue;
        hidden.add(cid);
        cnt += 1;
        for (const sub of childrenMap.get(cid) ?? []) queue.push(sub);
      }
      return cnt;
    };

    collapsedIds.forEach((cid) => {
      hiddenCounts.set(cid, collectExclusive(cid));
    });

    return {
      visibleTasks: activeRun.tasks.filter((t) => !hidden.has(t.id)),
      childCountMap: childCounts,
      hiddenCountMap: hiddenCounts,
    };
  }, [activeRun.tasks, collapsedIds, viewLayout]);

  const pushRoomMessage = useCallback(
    (runId: string, msg: Omit<LiveRoomMessage, "id" | "time">) => {
      const time = new Date().toTimeString().slice(0, 5);
      setRuns((prev) =>
        prev.map((r) =>
          r.id === runId
            ? {
                ...r,
                roomMessages: [
                  ...r.roomMessages,
                  { ...msg, id: `rm-${Date.now()}-${Math.random().toString(16).slice(2, 5)}`, time },
                ].slice(-40),
              }
            : r,
        ),
      );
    },
    [],
  );

  const appendTrace = useCallback(
    (runId: string, actor: string, summary: string, tone: InspectorTraceEvent["tone"]) => {
      const time = new Date().toTimeString().slice(0, 8);
      setRuns((prev) =>
        prev.map((r) =>
          r.id === runId
            ? {
                ...r,
                traces: [
                  { id: `tr-${Date.now()}-${Math.random().toString(16).slice(2, 5)}`, time, actor, summary, tone },
                  ...r.traces,
                ].slice(0, 24),
              }
            : r,
        ),
      );
    },
    [],
  );

  const updateTask = useCallback(
    (taskId: string, patch: Partial<OrchestratorTask>) => {
      setRuns((prev) =>
        prev.map((run) => {
          if (run.id !== activeRunId) return run;
          const nextTasks = run.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t));
          const doneIds = new Set(nextTasks.filter((t) => t.status === "done").map((t) => t.id));
          return {
            ...run,
            tasks: nextTasks.map((t) =>
              t.status === "blocked" && t.dependsOn.every((dep) => doneIds.has(dep))
                ? { ...t, status: "open" as OrchestratorStatus }
                : t,
            ),
          };
        }),
      );
    },
    [activeRunId],
  );

  const handleSendNodeMessage = useCallback(
    (taskId: string, text: string) => {
      const task = activeRun.tasks.find((t) => t.id === taskId);
      if (!task) return;
      const time = new Date().toTimeString().slice(0, 5);
      setRuns((prev) =>
        prev.map((r) =>
          r.id !== activeRunId
            ? r
            : {
                ...r,
                tasks: r.tasks.map((t) =>
                  t.id === taskId
                    ? {
                        ...t,
                        messages: [
                          ...(t.messages ?? []),
                          {
                            id: `nm-${Date.now()}`,
                            senderHandle: "林知遥",
                            senderName: "林知遥",
                            senderInitial: "林",
                            senderHue: "#2563eb",
                            time,
                            text,
                            tag: "指令",
                          },
                        ],
                      }
                    : t,
                ),
              },
        ),
      );
      pushRoomMessage(activeRunId, {
        senderName: "林知遥",
        senderInitial: "林",
        senderHue: "#2563eb",
        isSelf: true,
        text: `${task.agentHandle} ${text}`,
      });
      toast(`已发送给 ${task.agentHandle}`);
    },
    [activeRun.tasks, activeRunId, pushRoomMessage, toast],
  );

  const triggerLoopback = useCallback(
    (loopId: string) => {
      const loop = activeRun.loops.find((l) => l.id === loopId);
      if (!loop) return;
      const src = activeRun.tasks.find((t) => t.id === loop.source);
      const tgt = activeRun.tasks.find((t) => t.id === loop.target);
      if (!src || !tgt) return;
      const time = new Date().toTimeString().slice(0, 5);
      setRuns((prev) =>
        prev.map((r) => {
          if (r.id !== activeRunId) return r;
          return {
            ...r,
            loops: r.loops.map((l) => ({ ...l, active: l.id === loopId })),
            tasks: r.tasks.map((t) => {
              if (t.id === loop.target) {
                return {
                  ...t,
                  status: "returned",
                  attempt: Math.min(t.maxAttempts ?? 3, t.attempt + 1),
                  messages: [
                    ...(t.messages ?? []),
                    {
                      id: `lb-${Date.now()}`,
                      senderHandle: src.agentHandle,
                      senderName: src.ownerName,
                      senderInitial: src.ownerInitial,
                      senderHue: src.ownerHue,
                      brand: src.usedModel?.brand,
                      time,
                      text: loop.reason,
                      tag: "回环",
                    },
                  ],
                };
              }
              if (t.id === loop.source) return { ...t, status: "blocked" };
              return t;
            }),
          };
        }),
      );
      setSelectedTaskId(tgt.id);
      setSelectedLoopId(null);
      setInspectorTab("activity");
      appendTrace(activeRunId, src.agentHandle, `触发回环打回 ${tgt.agentHandle}`, "warn");
      pushRoomMessage(activeRunId, {
        senderName: src.ownerName,
        senderInitial: src.ownerInitial,
        senderHue: src.ownerHue,
        agentHandle: src.agentHandle,
        brand: src.usedModel?.brand,
        text: `已回环打回 ${tgt.agentHandle}：${loop.reason}`,
      });
    },
    [activeRun, activeRunId, appendTrace, pushRoomMessage],
  );

  const handleTogglePlay = useCallback(() => {
    if (playing) {
      stopPlayback();
      return;
    }
    const primaryLoop = activeRun.loops[0];
    if (!primaryLoop) {
      toast("当前流程没有回环规则");
      return;
    }
    const tgtTask = activeRun.tasks.find((t) => t.id === primaryLoop.target);
    const srcTask = activeRun.tasks.find((t) => t.id === primaryLoop.source);

    setPlaying(true);
    triggerLoopback(primaryLoop.id);

    playTimerRef.current = window.setTimeout(() => {
      setRuns((prev) =>
        prev.map((r) =>
          r.id !== activeRunId
            ? r
            : {
                ...r,
                tasks: r.tasks.map((t) =>
                  t.id === primaryLoop.target ? { ...t, status: "claimed" } : t,
                ),
              },
        ),
      );
      pushRoomMessage(activeRunId, {
        senderName: tgtTask?.ownerName ?? "林知遥",
        senderInitial: tgtTask?.ownerInitial ?? "林",
        senderHue: tgtTask?.ownerHue ?? "#2563eb",
        agentHandle: tgtTask?.agentHandle,
        brand: tgtTask?.usedModel?.brand,
        text: "收到返工指令，正在修复边界并重新提交…",
      });

      playTimerRef.current = window.setTimeout(() => {
        setRuns((prev) =>
          prev.map((r) =>
            r.id !== activeRunId
              ? r
              : {
                  ...r,
                  loops: r.loops.map((l) => ({ ...l, active: false })),
                  tasks: r.tasks.map((t) => {
                    if (t.id === primaryLoop.target) return { ...t, status: "done" };
                    if (t.id === primaryLoop.source) return { ...t, status: "claimed" };
                    return t;
                  }),
                },
          ),
        );
        setSelectedTaskId(primaryLoop.source);

        playTimerRef.current = window.setTimeout(() => {
          setRuns((prev) =>
            prev.map((r) => {
              if (r.id !== activeRunId) return r;
              const next = r.tasks.map((t) =>
                t.id === primaryLoop.source ? { ...t, status: "done" as OrchestratorStatus } : t,
              );
              const doneIds = new Set(next.filter((t) => t.status === "done").map((t) => t.id));
              return {
                ...r,
                tasks: next.map((t) =>
                  t.status === "blocked" && t.dependsOn.every((d) => doneIds.has(d))
                    ? { ...t, status: "open" as OrchestratorStatus }
                    : t,
                ),
              };
            }),
          );
          appendTrace(activeRunId, srcTask?.agentHandle ?? "review", "复检通过，已解锁下游", "done");
          pushRoomMessage(activeRunId, {
            senderName: srcTask?.ownerName ?? "苏清禾",
            senderInitial: srcTask?.ownerInitial ?? "苏",
            senderHue: srcTask?.ownerHue ?? "#7c3aed",
            agentHandle: srcTask?.agentHandle,
            brand: srcTask?.usedModel?.brand,
            text: "复检全部通过，已流转至下游。",
          });
          setPlaying(false);
          toast("推演完成 · 已通过");
        }, 1600);
      }, 1600);
    }, 1700);
  }, [activeRun, activeRunId, appendTrace, playing, pushRoomMessage, stopPlayback, toast, triggerLoopback]);

  const handleAddPresetStep = useCallback(
    (kind: "agent" | "review" | "gate", parentId?: string) => {
      const preset = STEP_PRESETS[kind];
      const newId = `${kind}-${Date.now().toString().slice(-4)}`;
      const attachTo = parentId ?? selectedTask?.id;
      const parent = activeRun.tasks.find((t) => t.id === attachTo);
      const count = activeRun.tasks.filter((t) => t.kind === kind).length + 1;
      const newTask: OrchestratorTask = {
        id: newId,
        title: `${preset.title} #${count}`,
        kind,
        status: parent && parent.status !== "done" ? "blocked" : "open",
        dependsOn: attachTo ? [attachTo] : [],
        agentHandle: preset.handle,
        ownerName: preset.ownerName,
        ownerInitial: preset.ownerInitial,
        ownerHue: preset.ownerHue,
        usedModel: preset.usedModel,
        toolTag: preset.toolTag,
        attempt: 0,
        maxAttempts: kind === "review" ? 3 : undefined,
        detail: preset.detail,
        messages: [],
        gateOptions: kind === "gate" ? ["通过并继续", "驳回重跑"] : undefined,
      };
      setRuns((prev) =>
        prev.map((r) => (r.id === activeRunId ? { ...r, tasks: [...r.tasks, newTask] } : r)),
      );
      setSelectedTaskId(newId);
      setSelectedLoopId(null);
      window.setTimeout(() => fitView({ padding: 0.16, duration: 260 }), 40);
      toast(`已添加「${newTask.title}」`);
    },
    [activeRun.tasks, activeRunId, fitView, selectedTask?.id, toast],
  );

  const handleInsertBetween = useCallback(
    (source: string, target: string) => {
      const preset = STEP_PRESETS.agent;
      const newId = `ins-${Date.now().toString().slice(-4)}`;
      const newTask: OrchestratorTask = {
        id: newId,
        title: "中间校验",
        kind: "agent",
        status: "open",
        dependsOn: [source],
        agentHandle: preset.handle,
        ownerName: preset.ownerName,
        ownerInitial: preset.ownerInitial,
        ownerHue: preset.ownerHue,
        usedModel: preset.usedModel,
        toolTag: "check",
        attempt: 0,
        detail: "在连线中点插入的智能体步骤。",
        messages: [],
      };
      setRuns((prev) =>
        prev.map((r) => {
          if (r.id !== activeRunId) return r;
          const updated = r.tasks.map((t) =>
            t.id !== target ? t : { ...t, dependsOn: [...t.dependsOn.filter((d) => d !== source), newId] },
          );
          return { ...r, tasks: [...updated, newTask] };
        }),
      );
      setSelectedTaskId(newId);
      window.setTimeout(() => fitView({ padding: 0.16, duration: 260 }), 40);
      toast("已插入步骤");
    },
    [activeRunId, fitView, toast],
  );

  const handleDeleteTask = (taskId: string) => {
    if (activeRun.tasks.length <= 1) return;
    setRuns((prev) =>
      prev.map((r) => {
        if (r.id !== activeRunId) return r;
        return {
          ...r,
          tasks: r.tasks
            .filter((t) => t.id !== taskId)
            .map((t) => ({ ...t, dependsOn: t.dependsOn.filter((d) => d !== taskId) })),
          loops: r.loops.filter((l) => l.source !== taskId && l.target !== taskId),
        };
      }),
    );
    setSelectedTaskId(activeRun.tasks[0].id);
    window.setTimeout(() => fitView({ padding: 0.16, duration: 240 }), 40);
    toast("已移除步骤");
  };

  const { nodes, edges } = useMemo(() => {
    const visibleIdSet = new Set(visibleTasks.map((t) => t.id));
    const orientation: "TB" | "LR" = viewLayout === "tree" ? "TB" : "LR";
    const forwardEdges: Edge<WorkflowEdgeData>[] = [];
    for (const task of visibleTasks) {
      for (const dep of task.dependsOn) {
        if (!visibleIdSet.has(dep)) continue;
        const src = visibleTasks.find((x) => x.id === dep);
        const state: WorkflowEdgeData["state"] =
          task.status === "claimed" || task.status === "returned"
            ? "active"
            : src?.status === "done" && (task.status === "done" || task.status === "open")
              ? "done"
              : src?.status === "claimed"
                ? "active"
                : "blocked";
        const srcRibbon = src ? getNodeRibbon(src.usedModel?.brand, src.kind) : null;
        const tgtRibbon = getNodeRibbon(task.usedModel?.brand, task.kind);
        forwardEdges.push({
          id: `${dep}->${task.id}`,
          source: dep,
          sourceHandle: "out",
          target: task.id,
          targetHandle: "in",
          type: "forward",
          data: {
            orientation,
            state,
            ribbonFrom: srcRibbon?.accent ?? "var(--line-strong)",
            ribbonTo: tgtRibbon.accent,
            onInsertBetween: handleInsertBetween,
          },
        });
      }
    }

    const activeLoops = activeRun.loops.filter(
      (l) => visibleIdSet.has(l.source) && visibleIdSet.has(l.target),
    );
    const loopSourceIds = new Set(activeLoops.map((l) => l.source));
    const loopTargetIds = new Set(activeLoops.map((l) => l.target));

    const rawNodes: Node[] = visibleTasks.map((task) => {
      const selected = !selectedLoopId && task.id === selectedTask?.id;
      if (viewLayout === "tree") {
        const data: SwarmOrbNodeData = {
          task,
          selected,
          hasLoopSource: loopSourceIds.has(task.id),
          hasLoopTarget: loopTargetIds.has(task.id),
          childCount: childCountMap.get(task.id) ?? 0,
          hiddenCount: hiddenCountMap.get(task.id) ?? 0,
          collapsed: collapsedIds.has(task.id),
          onToggleCollapse: toggleCollapse,
        };
        return { id: task.id, type: "orb", position: { x: 0, y: 0 }, data };
      }
      const data: OrchestratorNodeData = {
        task,
        selected,
        hasLoopSource: loopSourceIds.has(task.id),
        hasLoopTarget: loopTargetIds.has(task.id),
        onQuickAddChild: (id) => handleAddPresetStep("agent", id),
      };
      return { id: task.id, type: "orchestrator", position: { x: 0, y: 0 }, data };
    });

    const laidOutNodes = layoutGraph(rawNodes, forwardEdges, viewLayout);
    const outerRightX =
      laidOutNodes.reduce(
        (max, n) => Math.max(max, n.position.x + (viewLayout === "tree" ? ORB_NODE_WIDTH : NODE_WIDTH)),
        0,
      );

    const loopEdges: Edge<WorkflowEdgeData>[] = activeLoops.map((loop, idx) => ({
      id: loop.id,
      source: loop.source,
      sourceHandle: "loop-out",
      target: loop.target,
      targetHandle: "loop-in",
      type: "loopback",
      data: {
        isLoop: true,
        orientation,
        outerRightX: orientation === "TB" ? outerRightX : undefined,
        loopDepth: orientation === "TB" ? idx : 0,
        label: loop.label,
        state: loop.active ? "returning" : "idle",
        onSelectLoop: (eid) => {
          setSelectedLoopId(eid);
          setInspectorOpen(true);
          setInspectorTab("config");
        },
      },
    }));

    return { nodes: laidOutNodes, edges: [...forwardEdges, ...loopEdges] };
  }, [
    activeRun.loops,
    childCountMap,
    collapsedIds,
    handleAddPresetStep,
    handleInsertBetween,
    hiddenCountMap,
    selectedLoopId,
    selectedTask?.id,
    toggleCollapse,
    viewLayout,
    visibleTasks,
  ]);

  const handleConnect = useCallback(
    (conn: Connection) => {
      if (!conn.source || !conn.target) return;
      const srcNode = nodes.find((n) => n.id === conn.source);
      const tgtNode = nodes.find((n) => n.id === conn.target);
      const isBackEdge =
        conn.source === conn.target ||
        conn.sourceHandle === "loop-out" ||
        conn.targetHandle === "loop-in" ||
        (viewLayout === "tree"
          ? Boolean(srcNode && tgtNode && srcNode.position.y >= tgtNode.position.y)
          : Boolean(srcNode && tgtNode && srcNode.position.x >= tgtNode.position.x));

      if (isBackEdge) {
        const lid = `loop-${Date.now().toString().slice(-4)}`;
        setRuns((prev) =>
          prev.map((r) =>
            r.id === activeRunId
              ? {
                  ...r,
                  loops: [
                    ...r.loops,
                    { id: lid, source: conn.source, target: conn.target, label: "往回调用", reason: "手动连线创建的自动回调规则。" },
                  ],
                }
              : r,
          ),
        );
        setSelectedLoopId(lid);
        setInspectorOpen(true);
        setInspectorTab("config");
        toast("已创建回环");
        return;
      }

      setRuns((prev) =>
        prev.map((run) => {
          if (run.id !== activeRunId) return run;
          const target = run.tasks.find((t) => t.id === conn.target);
          if (!target || target.dependsOn.includes(conn.source)) return run;
          return {
            ...run,
            tasks: run.tasks.map((t) =>
              t.id === conn.target ? { ...t, dependsOn: [...t.dependsOn, conn.source] } : t,
            ),
          };
        }),
      );
      toast("已连接依赖");
    },
    [activeRunId, nodes, toast, viewLayout],
  );

  const handleRemoveDep = useCallback(
    (taskId: string, depId: string) => {
      setRuns((prev) =>
        prev.map((run) => {
          if (run.id !== activeRunId) return run;
          const nextTasks = run.tasks.map((t) =>
            t.id === taskId ? { ...t, dependsOn: t.dependsOn.filter((d) => d !== depId) } : t,
          );
          const doneIds = new Set(nextTasks.filter((t) => t.status === "done").map((t) => t.id));
          return {
            ...run,
            tasks: nextTasks.map((t) =>
              t.id === taskId && t.status === "blocked" && t.dependsOn.every((d) => doneIds.has(d))
                ? { ...t, status: "open" as OrchestratorStatus }
                : t,
            ),
          };
        }),
      );
    },
    [activeRunId],
  );

  const handleResolveGate = (taskId: string, opt: string) => {
    if (opt.includes("驳回")) {
      const gateLoop = activeRun.loops.find((l) => l.source === taskId);
      if (gateLoop) {
        triggerLoopback(gateLoop.id);
        return;
      }
    }
    updateTask(taskId, { gateResolved: opt, status: "done" });
    appendTrace(activeRunId, selectedTask?.ownerName ?? "负责人", `确认门：${opt}`, "done");
    toast(`已确认：${opt}`);
  };

  const doneCount = activeRun.tasks.filter((t) => t.status === "done").length;

  return (
    <div className="flex h-full w-full min-h-0 overflow-hidden bg-[var(--bg-canvas)]">
      {/* 全画布无边框沉浸区：工具条悬浮嵌入画布内，无死板分隔线与厚重边框 */}
      <div className="relative flex flex-1 min-w-0 flex-col">
        <ReactFlow
          key={`${activeRunId}-${viewLayout}`}
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          onNodeClick={(_, n) => {
            setSelectedLoopId(null);
            setSelectedTaskId(n.id);
            setInspectorTab("activity");
            if (!embedded && !inspectorOpen) setInspectorOpen(true);
          }}
          onEdgeClick={(_, e) => {
            if (e.type === "loopback") {
              setSelectedLoopId(e.id);
              setInspectorOpen(true);
              setInspectorTab("config");
            }
          }}
          onPaneClick={() => setSwitcherOpen(false)}
          onConnect={handleConnect}
          fitView
          fitViewOptions={{ padding: viewLayout === "tree" ? 0.18 : 0.14, minZoom: 0.35, maxZoom: 1.05 }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={22}
            size={1.2}
            color="color-mix(in srgb, var(--ink) 12%, transparent)"
          />
          <Controls showInteractive={false} />
          {!embedded && (
            <MiniMap
              pannable
              zoomable
              nodeColor={(n) => {
                const task = (n.data as { task?: OrchestratorTask })?.task;
                if (!task) return "var(--line-strong)";
                return getNodeRibbon(task.usedModel?.brand, task.kind).accent;
              }}
              maskColor="color-mix(in srgb, var(--bg-canvas) 76%, transparent)"
            />
          )}
        </ReactFlow>

        {/* 左上悬浮无边框流程切换器（直接嵌入画布，无生硬橙棕外框） */}
        <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-wrap items-center gap-2">
          <div className="pointer-events-auto relative">
            <button
              type="button"
              onClick={() => setSwitcherOpen((v) => !v)}
              className="ax-glass-float flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-bold tracking-tight text-[var(--ink)] transition-all hover:bg-[var(--bg-surface)]"
            >
              <span
                style={{
                  background: `linear-gradient(135deg, ${getNodeRibbon(activeRun.tasks[0]?.usedModel?.brand, "agent").from}, ${getNodeRibbon(activeRun.tasks[0]?.usedModel?.brand, "agent").to})`,
                }}
                className="h-2 w-2 rounded-full"
              />
              <span>{activeRun.name}</span>
              <ChevronDown className={cn("h-3.5 w-3.5 text-[var(--ink-muted)] transition-transform", switcherOpen && "rotate-180")} />
            </button>

            <AnimatePresence>
              {switcherOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  className="ax-glass-float absolute left-0 top-full mt-1.5 w-[256px] rounded-[14px] p-1.5 shadow-[var(--shadow-float)]"
                >
                  {runs.map((r) => {
                    const active = r.id === activeRunId;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          stopPlayback();
                          setActiveRunId(r.id);
                          setCollapsedIds(new Set());
                          setViewLayout(r.defaultView ?? "tree");
                          setSelectedLoopId(null);
                          setSelectedTaskId(r.tasks[0].id);
                          setSwitcherOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 text-left transition-colors",
                          active ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]" : "hover:bg-[var(--bg-subtle)]/70",
                        )}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-[12.5px] font-semibold">{r.name}</div>
                          <div className="truncate text-[10.5px] text-[var(--ink-muted)]">{r.room}</div>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <span className="ax-glass-float hidden sm:inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--ink-2)] tabular-nums">
            {doneCount}/{activeRun.tasks.length} 完成
          </span>
        </div>

        {/* 右上悬浮无边框控制组：蜂群树 | 详情卡 + 快捷添加 + 推演 + 折叠抽屉 */}
        <div className="pointer-events-none absolute right-3 top-3 z-20 flex flex-wrap items-center justify-end gap-1.5">
          {/* 视角切换：蜂群树（多智能体圆形头像树）⇄ 详情卡（丝带全信息） */}
          <div className="ax-glass-float pointer-events-auto flex items-center rounded-full p-0.5">
            {[
              { id: "tree" as const, label: "蜂群树", icon: Network },
              { id: "card" as const, label: "详情卡", icon: LayoutGrid },
            ].map((item) => {
              const Icon = item.icon;
              const active = viewLayout === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setViewLayout(item.id)}
                  className={cn(
                    "relative flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors",
                    active ? "text-[var(--ink)]" : "text-[var(--ink-muted)] hover:text-[var(--ink)]",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId={embedded ? "canvas-mode-embed" : "canvas-mode-full"}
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

          {!embedded && (
            <div className="ax-glass-float pointer-events-auto hidden lg:flex items-center gap-0.5 rounded-full p-0.5">
              <button
                type="button"
                onClick={() => handleAddPresetStep("agent")}
                className="flex h-[26px] items-center gap-1 rounded-full px-2 text-[11px] font-medium text-[var(--ink-2)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink)]"
                title="添加智能体"
              >
                <Bot className="h-3 w-3 text-[var(--accent)]" />
              </button>
              <button
                type="button"
                onClick={() => handleAddPresetStep("review")}
                className="flex h-[26px] items-center gap-1 rounded-full px-2 text-[11px] font-medium text-[var(--ink-2)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink)]"
                title="添加自动评审"
              >
                <ShieldCheck className="h-3 w-3 text-[#7c3aed]" />
              </button>
              <button
                type="button"
                onClick={() => handleAddPresetStep("gate")}
                className="flex h-[26px] items-center gap-1 rounded-full px-2 text-[11px] font-medium text-[var(--ink-2)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink)]"
                title="添加人工确认门"
              >
                <UserCheck className="h-3 w-3 text-[var(--warn)]" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              stopPlayback();
              setRuns(INITIAL_RUNS);
              setCollapsedIds(new Set());
              setSelectedLoopId(null);
              toast("已重置");
            }}
            className="ax-glass-float pointer-events-auto flex h-[30px] w-[30px] items-center justify-center rounded-full text-[var(--ink-2)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink)]"
            title="重置流程"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleTogglePlay}
            className={cn(
              "pointer-events-auto flex h-[30px] items-center gap-1 rounded-full px-3 text-[11.5px] font-semibold shadow-sm transition-opacity hover:opacity-92",
              playing ? "bg-[var(--warn)] text-white" : "bg-[var(--accent)] text-[var(--ink-on-accent)]",
            )}
          >
            {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 fill-current" />}
            {playing ? "停止" : "推演"}
          </button>

          {!embedded && (
            <button
              type="button"
              onClick={() => setInspectorOpen((v) => !v)}
              className="ax-glass-float pointer-events-auto flex h-[30px] w-[30px] items-center justify-center rounded-full text-[var(--ink-2)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink)]"
              title={inspectorOpen ? "收起右侧详情" : "展开右侧详情"}
            >
              {inspectorOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        {/* 底部极简一行实时聊天栏（仅独立协作图页显示） */}
        {!embedded && (
          <LiveChatDock
            roomName={activeRun.room}
            messages={activeRun.roomMessages}
            onSend={(text) =>
              pushRoomMessage(activeRunId, {
                senderName: "林知遥",
                senderInitial: "林",
                senderHue: "#2563eb",
                isSelf: true,
                text,
              })
            }
          />
        )}
      </div>

      {/* 可平滑折叠的右侧精修抽屉 */}
      {!embedded && (
        <AnimatePresence initial={false}>
          {inspectorOpen && (
            <motion.div
              key="canvas-inspector-wrap"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 348, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 360, damping: 36 }}
              className="hidden md:flex shrink-0 overflow-hidden"
            >
              <NodeInspector
                tab={inspectorTab}
                onTabChange={setInspectorTab}
                task={selectedTask}
                allTasks={activeRun.tasks}
                loops={activeRun.loops}
                selectedLoop={selectedLoop}
                traces={activeRun.traces}
                onUpdateTask={updateTask}
                onDeleteTask={handleDeleteTask}
                onRemoveDep={handleRemoveDep}
                onTriggerLoop={triggerLoopback}
                onDeleteLoop={(lid) => {
                  setRuns((prev) =>
                    prev.map((r) =>
                      r.id === activeRunId ? { ...r, loops: r.loops.filter((l) => l.id !== lid) } : r,
                    ),
                  );
                  setSelectedLoopId(null);
                  toast("已删除回环");
                }}
                onClearLoopSelection={() => setSelectedLoopId(null)}
                onSendNodeMessage={handleSendNodeMessage}
                onResolveGate={handleResolveGate}
              />
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}

export function CanvasPage({ embedded = false }: { embedded?: boolean }) {
  return (
    <ReactFlowProvider>
      <CanvasInner embedded={embedded} />
    </ReactFlowProvider>
  );
}
