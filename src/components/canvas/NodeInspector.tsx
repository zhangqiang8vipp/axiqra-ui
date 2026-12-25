import { useState } from "react";
import { motion } from "motion/react";
import {
  Activity,
  Check,
  CheckCircle2,
  Circle,
  History,
  Lock,
  MessageSquare,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AgentIcon } from "@/components/AgentAvatar";
import {
  AgentSilkRibbon,
  MODEL_RIBBONS,
  getNodeRibbon,
} from "@/components/canvas/agentBrandTheme";
import type {
  OrchestratorKind,
  OrchestratorStatus,
  OrchestratorTask,
} from "@/components/canvas/WorkflowNodes";
import { Select } from "@/components/ui/Select";
import { MODEL_CATALOG } from "@/data/mockData";
import { cn } from "@/lib/utils";

export interface InspectorLoopRule {
  id: string;
  source: string;
  target: string;
  label: string;
  reason: string;
  active?: boolean;
}

export interface InspectorTraceEvent {
  id: string;
  time: string;
  actor: string;
  summary: string;
  tone: "normal" | "done" | "warn" | "info";
}

const STATUS_LABEL: Record<OrchestratorStatus, string> = {
  open: "待执行",
  blocked: "等待前置",
  claimed: "执行中",
  done: "已通过",
  returned: "被打回",
  failed: "失败",
};

/**
 * 协作图右侧精修抽屉：
 * - 默认打开「动态」（当前智能体进度条、子步骤清单、相关智能体消息与快捷指令）。
 * - 「配置」采用分层卡片化设计（基础信息 / 智能体与模型丝带选择 / 依赖与回环 / 执行参数 2x2）。
 * - 「轨迹」展示完整编排与往回调用流水。
 */
export function NodeInspector({
  tab,
  onTabChange,
  task,
  allTasks,
  loops,
  selectedLoop,
  traces,
  onUpdateTask,
  onDeleteTask,
  onRemoveDep,
  onTriggerLoop,
  onDeleteLoop,
  onClearLoopSelection,
  onSendNodeMessage,
  onResolveGate,
}: {
  tab: "activity" | "config" | "trace";
  onTabChange: (t: "activity" | "config" | "trace") => void;
  task: OrchestratorTask | undefined;
  allTasks: OrchestratorTask[];
  loops: InspectorLoopRule[];
  selectedLoop: InspectorLoopRule | null;
  traces: InspectorTraceEvent[];
  onUpdateTask: (taskId: string, patch: Partial<OrchestratorTask>) => void;
  onDeleteTask: (taskId: string) => void;
  onRemoveDep: (taskId: string, depId: string) => void;
  onTriggerLoop: (loopId: string) => void;
  onDeleteLoop: (loopId: string) => void;
  onClearLoopSelection: () => void;
  onSendNodeMessage: (taskId: string, text: string) => void;
  onResolveGate: (taskId: string, opt: string) => void;
}) {
  const [reply, setReply] = useState("");
  const ribbon = task ? getNodeRibbon(task.usedModel?.brand, task.kind) : MODEL_RIBBONS.deepseek;
  const isMine = task?.ownerName === "林知遥";

  const steps = task?.progressSteps ?? [
    { label: "等待前置依赖就绪", state: task?.status === "blocked" ? "active" : "done" },
    { label: "认领并执行当前步骤", state: task?.status === "claimed" ? "active" : task?.status === "done" ? "done" : "pending" },
    { label: "回传结果并通知下游", state: task?.status === "done" ? "done" : "pending" },
  ];
  const doneSteps = steps.filter((s) => s.state === "done").length;
  const pct = task?.status === "done" ? 100 : Math.round(((doneSteps + (task?.status === "claimed" ? 0.5 : 0)) / Math.max(1, steps.length)) * 100);

  const submitReply = () => {
    if (!task) return;
    const t = reply.trim();
    if (!t) return;
    onSendNodeMessage(task.id, t);
    setReply("");
  };

  return (
    <aside className="hidden md:flex w-[348px] shrink-0 flex-col border-l bg-[var(--bg-surface)]">
      {/* 顶部三页签：默认「动态」 */}
      <div className="flex shrink-0 items-center gap-1 border-b p-1.5">
        {[
          { id: "activity" as const, label: "动态", icon: Activity },
          { id: "config" as const, label: selectedLoop ? "回环" : "配置", icon: SlidersHorizontal },
          { id: "trace" as const, label: `轨迹`, icon: History, badge: traces.length },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "flex flex-1 items-center justify-center gap-1 rounded-[var(--radius-sm)] py-1.5 text-[11.5px] font-semibold transition-colors",
                active
                  ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                  : "text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
              {item.badge !== undefined && (
                <span className="rounded bg-[var(--bg-subtle)] px-1 py-0.2 font-mono text-[9.5px] tabular-nums text-[var(--ink-muted)]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 轨迹时间线 */}
      {tab === "trace" && (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2">
          {traces.map((tr) => (
            <div
              key={tr.id}
              className={cn(
                "rounded-[11px] border px-3 py-2 text-[11.5px] space-y-0.5",
                tr.tone === "warn" && "border-[var(--warn)]/40 bg-[var(--warn-soft)]/45",
                tr.tone === "done" && "border-[var(--signal)]/30 bg-[var(--signal-soft)]/40",
                tr.tone === "info" && "bg-[var(--bg-elevated)]",
                tr.tone === "normal" && "border-[var(--accent)]/30 bg-[var(--accent-soft)]/35",
              )}
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="font-mono font-semibold text-[var(--ink-2)]">{tr.actor}</span>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">{tr.time}</span>
              </div>
              <div className="leading-snug text-[var(--ink)]">{tr.summary}</div>
            </div>
          ))}
        </div>
      )}

      {/* 回环规则详情 */}
      {tab === "config" && selectedLoop && (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          <div className="rounded-[12px] border border-[var(--warn)]/45 bg-[var(--warn-soft)]/40 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--warn)]">
                <RotateCcw className="h-3.5 w-3.5" />
                {selectedLoop.label}
              </span>
              <button
                onClick={onClearLoopSelection}
                className="text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                返回节点
              </button>
            </div>
            <p className="text-[12px] leading-relaxed text-[var(--ink-2)]">{selectedLoop.reason}</p>
          </div>

          <div className="rounded-[12px] border bg-[var(--bg-elevated)] p-3 space-y-2 text-[12px]">
            <div className="flex justify-between gap-2">
              <span className="text-[var(--ink-muted)]">触发节点</span>
              <span className="font-semibold truncate">{allTasks.find((t) => t.id === selectedLoop.source)?.title}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--ink-muted)]">回调目标</span>
              <span className="font-semibold truncate">{allTasks.find((t) => t.id === selectedLoop.target)?.title}</span>
            </div>
          </div>

          <button
            onClick={() => onTriggerLoop(selectedLoop.id)}
            className="flex w-full items-center justify-center gap-1.5 rounded-[10px] bg-[var(--warn)] py-2 text-[12px] font-semibold text-white hover:opacity-92"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            立即触发往回调用
          </button>
          <button
            onClick={() => onDeleteLoop(selectedLoop.id)}
            className="flex w-full items-center justify-center gap-1.5 rounded-[10px] border py-1.5 text-[12px] text-[var(--ink-muted)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            删除此回环规则
          </button>
        </div>
      )}

      {/* 默认「动态」视图：丝带 Hero + 当前智能体进度 + 相关消息 + 快捷发消息 */}
      {tab === "activity" && task && (
        <div className="flex flex-1 min-h-0 flex-col">
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
            {/* 1. 丝带 Hero 卡片（一眼看清当前智能体、模型、状态与进度） */}
            <div
              style={{
                borderColor: `color-mix(in srgb, ${ribbon.accent} 28%, var(--line))`,
              }}
              className="relative overflow-hidden rounded-[13px] border bg-[var(--bg-elevated)] p-3.5 shadow-xs"
            >
              <AgentSilkRibbon idSuffix={`hero-${task.id}`} ribbon={ribbon} />
              <div
                aria-hidden="true"
                style={{ background: `linear-gradient(90deg, ${ribbon.from}, ${ribbon.mid}, ${ribbon.to})` }}
                className="absolute inset-x-0 top-0 h-[3px]"
              />
              <div className="relative z-[1] space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-bold tracking-tight">{task.title}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-mono font-medium text-[var(--ink-2)]">{task.agentHandle}</span>
                      <span className="text-[var(--ink-muted)]">·</span>
                      <span className="text-[var(--ink-muted)]">{task.ownerName}</span>
                    </div>
                  </div>
                  <span
                    style={{
                      backgroundColor: ribbon.wash,
                      color: ribbon.accent,
                    }}
                    className="shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                  >
                    {STATUS_LABEL[task.status]}
                  </span>
                </div>

                {/* 模型丝带胶囊 */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {task.usedModel ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border bg-[var(--bg-surface)]/90 px-2.5 py-0.5 text-[11px] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                      <AgentIcon brand={task.usedModel.brand} size={13} />
                      {task.usedModel.label}
                    </span>
                  ) : (
                    <span className="rounded-full border bg-[var(--bg-surface)]/80 px-2 py-0.5 text-[10.5px] text-[var(--ink-muted)]">
                      无需模型
                    </span>
                  )}
                  <span className="font-mono text-[11px] font-semibold tabular-nums" style={{ color: ribbon.accent }}>
                    {pct}%
                  </span>
                </div>

                {/* 平滑丝带进度条 */}
                <div className="h-[5px] w-full overflow-hidden rounded-full bg-[var(--bg-surface)]/90">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ type: "spring", stiffness: 200, damping: 28 }}
                    style={{ background: `linear-gradient(90deg, ${ribbon.from}, ${ribbon.mid}, ${ribbon.to})` }}
                    className="h-full rounded-full"
                  />
                </div>

                {/* 执行步骤清单 */}
                <div className="space-y-1.5 pt-0.5">
                  {steps.map((s, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-[11.5px]">
                      {s.state === "done" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--signal)]" />
                      ) : s.state === "active" ? (
                        <Sparkles className="h-3.5 w-3.5 shrink-0 ax-pulse-dot" style={{ color: ribbon.accent }} />
                      ) : (
                        <Circle className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]/50" />
                      )}
                      <span
                        className={cn(
                          "leading-snug",
                          s.state === "pending" ? "text-[var(--ink-muted)]" : "text-[var(--ink)] font-medium",
                        )}
                      >
                        {s.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 人工确认门按钮（若当前是确认门） */}
            {task.kind === "gate" && task.gateOptions && (
              <div className="space-y-1.5 rounded-[12px] border border-[var(--warn)]/45 p-3" data-trust-zone>
                <div className="flex items-center justify-between text-[11.5px] font-bold">
                  <span>需要你确认</span>
                  {task.gateResolved && (
                    <span className="inline-flex items-center gap-0.5 text-[10.5px] text-[var(--signal-ink)]">
                      <Check className="h-3 w-3" />
                      已处理
                    </span>
                  )}
                </div>
                <div className="space-y-1.5">
                  {task.gateOptions.map((opt) => {
                    const active = task.gateResolved === opt;
                    const isReject = opt.includes("驳回");
                    return (
                      <button
                        key={opt}
                        onClick={() => onResolveGate(task.id, opt)}
                        className={cn(
                          "w-full rounded-[9px] border px-2.5 py-1.5 text-left text-[11.5px] font-medium transition-colors",
                          active
                            ? "border-[var(--signal)] bg-[var(--signal-soft)] text-[var(--signal-ink)]"
                            : isReject
                              ? "bg-[var(--bg-elevated)] hover:border-[var(--warn)] hover:text-[var(--warn)]"
                              : "bg-[var(--bg-elevated)] hover:border-[var(--accent)]",
                        )}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. 与当前智能体相关的消息 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="h-3 w-3" />
                  相关消息
                </span>
                <span className="tabular-nums">{task.messages?.length ?? 0} 条</span>
              </div>

              {(task.messages ?? []).length === 0 ? (
                <div className="rounded-[11px] border border-dashed px-3 py-4 text-center text-[11.5px] text-[var(--ink-muted)]">
                  暂无关联消息，可在下方直接向 {task.agentHandle} 补充指令。
                </div>
              ) : (
                <div className="space-y-2">
                  {(task.messages ?? []).map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        "rounded-[11px] border px-3 py-2 space-y-1",
                        m.tag === "回环"
                          ? "border-[var(--warn)]/40 bg-[var(--warn-soft)]/35"
                          : "bg-[var(--bg-elevated)]",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            style={{ backgroundColor: m.senderHue }}
                            className="flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full text-[9px] font-semibold text-white"
                          >
                            {m.senderInitial}
                          </span>
                          <span className="truncate font-mono font-semibold text-[var(--ink-2)]">
                            {m.senderHandle}
                          </span>
                          {m.brand && <AgentIcon brand={m.brand} size={11} />}
                          {m.tag && (
                            <span
                              className={cn(
                                "shrink-0 rounded px-1 py-0.2 text-[9.5px] font-semibold",
                                m.tag === "回环"
                                  ? "bg-[var(--warn-soft)] text-[var(--warn)]"
                                  : "bg-[var(--bg-subtle)] text-[var(--ink-muted)]",
                              )}
                            >
                              {m.tag}
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                          {m.time}
                        </span>
                      </div>
                      <p className="text-[11.5px] leading-relaxed text-[var(--ink)]">{m.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 底部直接发消息给当前智能体 */}
          <div className="shrink-0 border-t bg-[var(--bg-surface)] p-2.5">
            <div className="flex items-center gap-2 rounded-full border bg-[var(--bg-elevated)] pl-3 pr-1.5 py-1 focus-within:border-[var(--accent)]">
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    submitReply();
                  }
                }}
                placeholder={`补充指令给 ${task.agentHandle}…`}
                className="flex-1 bg-transparent text-[12px] outline-none placeholder:text-[var(--ink-muted)]"
              />
              <button
                type="button"
                onClick={submitReply}
                disabled={!reply.trim()}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white disabled:opacity-35"
                title="发送"
              >
                <Send className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 精修版「配置」视图：分层 Bento 卡片 + 模型丝带选择器（无大片空白） */}
      {tab === "config" && !selectedLoop && task && (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {/* 1. 基础信息卡片 */}
          <div className="rounded-[12px] border bg-[var(--bg-elevated)] p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[var(--ink-2)]">基础信息</span>
              <button
                onClick={() => onDeleteTask(task.id)}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
              >
                <Trash2 className="h-3 w-3" />
                删除
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[10.5px] text-[var(--ink-muted)]">步骤标题</label>
              <input
                value={task.title}
                onChange={(e) => onUpdateTask(task.id, { title: e.target.value })}
                className="w-full rounded-[8px] border bg-[var(--bg-surface)] px-2.5 py-1.5 text-[12.5px] font-semibold outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10.5px] text-[var(--ink-muted)]">角色类型</label>
                <Select
                  value={task.kind}
                  onValueChange={(v) => onUpdateTask(task.id, { kind: v as OrchestratorKind })}
                  size="xs"
                  className="w-full"
                  options={[
                    { value: "trigger", label: "入口" },
                    { value: "agent", label: "智能体" },
                    { value: "review", label: "自动评审" },
                    { value: "gate", label: "人工确认" },
                    { value: "archive", label: "归档沉淀" },
                  ]}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10.5px] text-[var(--ink-muted)]">当前状态</label>
                <Select
                  value={task.status}
                  onValueChange={(v) => onUpdateTask(task.id, { status: v as OrchestratorStatus })}
                  size="xs"
                  className="w-full"
                  options={[
                    { value: "open", label: "待执行" },
                    { value: "blocked", label: "等待前置" },
                    { value: "claimed", label: "执行中" },
                    { value: "done", label: "已通过" },
                    { value: "returned", label: "被打回" },
                    { value: "failed", label: "失败" },
                  ]}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10.5px] text-[var(--ink-muted)]">职责说明</label>
              <textarea
                value={task.detail}
                onChange={(e) => onUpdateTask(task.id, { detail: e.target.value })}
                rows={2}
                className="w-full resize-none rounded-[8px] border bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11.5px] outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          {/* 2. 智能体与模型丝带切换（仅本人名下可改） */}
          <div className="rounded-[12px] border bg-[var(--bg-elevated)] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[var(--ink-2)]">智能体与模型</span>
              {!isMine && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] text-[var(--ink-muted)]">
                  <Lock className="h-2.5 w-2.5" />
                  仅 {task.ownerName} 可改
                </span>
              )}
            </div>

            <div className="flex items-center justify-between rounded-[8px] border bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11.5px]">
              <span className="font-mono font-semibold text-[var(--ink)]">{task.agentHandle}</span>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--ink-2)]">
                <span
                  style={{ backgroundColor: task.ownerHue }}
                  className="flex h-[15px] w-[15px] items-center justify-center rounded-full text-[8.5px] font-semibold text-white"
                >
                  {task.ownerInitial}
                </span>
                {task.ownerName}
              </span>
            </div>

            {isMine ? (
              <div className="grid grid-cols-2 gap-1.5">
                {MODEL_CATALOG.slice(0, 4).map((m) => {
                  const mr = MODEL_RIBBONS[m.brand];
                  const active = task.usedModel?.label === m.label;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        onUpdateTask(task.id, { usedModel: { id: m.id, brand: m.brand, label: m.label } })
                      }
                      style={
                        active
                          ? { borderColor: mr.accent, backgroundColor: mr.wash }
                          : undefined
                      }
                      className={cn(
                        "relative flex items-center gap-1.5 overflow-hidden rounded-[8px] border px-2 py-1.5 text-left text-[11px] font-medium transition-colors",
                        active ? "font-semibold text-[var(--ink)]" : "bg-[var(--bg-surface)] text-[var(--ink-2)] hover:border-[var(--line-strong)]",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        style={{ background: `linear-gradient(180deg, ${mr.from}, ${mr.to})` }}
                        className="absolute inset-y-0 left-0 w-[2.5px]"
                      />
                      <AgentIcon brand={m.brand} size={13} />
                      <span className="truncate">{m.label.replace(" Pro", "").replace(" Codex", "")}</span>
                    </button>
                  );
                })}
              </div>
            ) : task.usedModel ? (
              <div className="flex items-center justify-between rounded-[8px] border bg-[var(--bg-surface)] px-2.5 py-2 text-[11.5px]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <AgentIcon brand={task.usedModel.brand} size={14} />
                  {task.usedModel.label}
                </span>
                <span className="text-[10.5px] text-[var(--ink-muted)]">当前上报</span>
              </div>
            ) : (
              <div className="text-[11px] text-[var(--ink-muted)]">该节点为流程节点，无需模型。</div>
            )}
          </div>

          {/* 3. 前置依赖与回环策略 */}
          <div className="rounded-[12px] border bg-[var(--bg-elevated)] p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[var(--ink-2)]">依赖与回环</span>
              <span className="text-[10px] text-[var(--ink-muted)]">反向连线即回环</span>
            </div>
            {task.dependsOn.length === 0 ? (
              <div className="text-[11px] text-[var(--ink-muted)]">无前置依赖（起始节点）</div>
            ) : (
              <div className="flex flex-wrap gap-1">
                {task.dependsOn.map((depId) => {
                  const dep = allTasks.find((t) => t.id === depId);
                  if (!dep) return null;
                  return (
                    <span
                      key={depId}
                      className="inline-flex items-center gap-1 rounded-full border bg-[var(--bg-surface)] px-2 py-0.5 text-[11px]"
                    >
                      <span className="max-w-[160px] truncate">{dep.title}</span>
                      <button
                        onClick={() => onRemoveDep(task.id, depId)}
                        className="text-[var(--ink-muted)] hover:text-[var(--danger)]"
                        title="移除依赖"
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {loops.some((l) => l.source === task.id) && (
              <div className="space-y-1.5 pt-1">
                {loops
                  .filter((l) => l.source === task.id)
                  .map((l) => (
                    <button
                      key={l.id}
                      onClick={() => onTriggerLoop(l.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-[8px] border border-[var(--warn)]/40 bg-[var(--warn-soft)]/45 px-2.5 py-1.5 text-[11.5px] font-semibold text-[var(--warn)] hover:bg-[var(--warn-soft)]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <RotateCcw className="h-3 w-3" />
                        {l.label}
                      </span>
                      <span className="text-[10px] opacity-85">演练</span>
                    </button>
                  ))}
              </div>
            )}
          </div>

          {/* 4. 执行参数 2x2 指标卡 */}
          <div className="grid grid-cols-2 gap-2">
            {[
              {
                label: "当前轮次",
                value:
                  task.attempt > 0
                    ? task.maxAttempts
                      ? `${task.attempt}/${task.maxAttempts}`
                      : `#${task.attempt}`
                    : "待命",
              },
              { label: "租约时长", value: task.leaseSec ? `${task.leaseSec}s` : "默认" },
              { label: "最近耗时", value: task.duration ?? "—" },
              { label: "工具标识", value: task.toolTag ?? "—" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-[10px] border bg-[var(--bg-elevated)] px-3 py-2">
                <div className="text-[10px] text-[var(--ink-muted)]">{stat.label}</div>
                <div className="mt-0.5 truncate font-mono text-[12px] font-semibold tabular-nums text-[var(--ink)]">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
