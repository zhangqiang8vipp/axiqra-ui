import { memo, type CSSProperties } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  BookOpen,
  Bot,
  Check,
  Plus,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  Zap,
} from "lucide-react";
import { AgentIcon } from "@/components/AgentAvatar";
import {
  AgentSilkRibbon,
  getNodeRibbon,
  type NodeAgentMessage,
  type NodeProgressStep,
} from "@/components/canvas/agentBrandTheme";
import type { ModelBrand } from "@/data/mockData";
import { cn } from "@/lib/utils";

/** 严格对齐后端 agent_room_messages.kind 与 status 及 agent_task_gates */
export type OrchestratorKind = "trigger" | "agent" | "review" | "gate" | "archive";
export type OrchestratorStatus = "open" | "blocked" | "claimed" | "done" | "returned" | "failed";

export interface OrchestratorTask {
  id: string;
  title: string;
  kind: OrchestratorKind;
  status: OrchestratorStatus;
  dependsOn: string[];
  agentHandle: string;
  ownerName: string;
  ownerInitial: string;
  ownerHue: string;
  usedModel?: { id?: string; brand: ModelBrand; label: string };
  supportedModelIds?: string[];
  toolTag?: string;
  duration?: string;
  /** 实时状态短文案（如「校验索引回滚…」） */
  activity?: string;
  leaseSec?: number;
  attempt: number;
  maxAttempts?: number;
  detail: string;
  progressSteps?: NodeProgressStep[];
  messages?: NodeAgentMessage[];
  gateOptions?: string[];
  gateResolved?: string;
}

export interface OrchestratorNodeData extends Record<string, unknown> {
  task: OrchestratorTask;
  selected: boolean;
  hasLoopTarget?: boolean;
  hasLoopSource?: boolean;
  onQuickAddChild?: (taskId: string) => void;
}

export const NODE_WIDTH = 246;
export const NODE_HEIGHT = 70;

function KindBadgeIcon({ kind, color }: { kind: OrchestratorKind; color: string }) {
  const cls = "h-[18px] w-[18px]";
  switch (kind) {
    case "trigger":
      return <Zap className={cls} style={{ color }} />;
    case "review":
      return <ShieldCheck className={cls} style={{ color }} />;
    case "gate":
      return <UserCheck className={cls} style={{ color }} />;
    case "archive":
      return <BookOpen className={cls} style={{ color }} />;
    default:
      return <Bot className={cls} style={{ color }} />;
  }
}

/**
 * 详情卡（复刻 Landing 英雄卡片的高级极简美学 + 品牌丝带背景）：
 * - 入口 / 总控节点：圆润方形中心卡片（头像 + 模型角标 + 居中小标题）
 * - 智能体 / 评审 / 确认 / 归档节点：轻盈圆角条卡（左侧裸品牌图标 · 中间标题 + 负责人/当前动作 · 右侧丝带状态圆点）
 * - 内置当前智能体专属的极淡 SVG 丝带光影与细腻投影，绝无笨重三栏框线。
 */
function OrchestratorNodeCardInner({ data }: NodeProps<Node<OrchestratorNodeData>>) {
  const { task, selected, hasLoopSource, hasLoopTarget, onQuickAddChild } = data;
  const ribbon = getNodeRibbon(task.usedModel?.brand, task.kind);
  const isRunning = task.status === "claimed";
  const isDone = task.status === "done";
  const isReturned = task.status === "returned";
  const isRootHub = task.kind === "trigger";

  const subtitle = isRunning
    ? task.activity ?? `${task.ownerName} · 执行中`
    : isReturned
      ? `${task.ownerName} · 按反馈返工`
      : task.usedModel
        ? `${task.ownerName} · ${task.usedModel.label}`
        : `${task.ownerName} · ${task.agentHandle}`;

  const ringStyle = {
    "--node-r1": ribbon.from,
    "--node-r2": ribbon.to,
  } as CSSProperties;

  // 入口 / 总控节点：复刻参考图左侧「协作中心」精致方形卡
  if (isRootHub) {
    return (
      <div style={{ width: NODE_WIDTH, height: NODE_HEIGHT }} className="group/node relative flex items-center justify-end pr-1">
        <Handle
          id="in"
          type="target"
          position={Position.Left}
          style={{ opacity: 0 }}
          className="!h-2 !w-2 !border-0"
        />

        <div
          data-trust-zone={undefined}
          style={{
            borderColor: selected ? ribbon.accent : "color-mix(in srgb, var(--line-strong) 80%, transparent)",
            boxShadow: selected
              ? `0 0 0 2px color-mix(in srgb, ${ribbon.accent} 24%, transparent), 0 18px 36px -18px ${ribbon.accent}55`
              : "0 12px 28px -16px rgba(15,23,42,0.16), 0 2px 6px rgba(15,23,42,0.04)",
          }}
          className="relative flex h-[98px] w-[124px] flex-col items-center justify-center gap-2 overflow-hidden rounded-[20px] border bg-[var(--bg-elevated)] transition-transform duration-150 group-hover/node:scale-[1.02]"
        >
          <AgentSilkRibbon idSuffix={`hub-${task.id}`} ribbon={ribbon} subtle />
          <div className="relative z-[1] flex items-center justify-center">
            <div
              style={{ backgroundColor: task.ownerHue }}
              className="flex h-[44px] w-[44px] items-center justify-center rounded-full text-[16px] font-bold text-white shadow-sm"
            >
              {task.ownerInitial}
            </div>
            {task.usedModel && (
              <span className="absolute -bottom-1 -right-1 flex h-[20px] w-[20px] items-center justify-center rounded-full border-2 border-[var(--bg-elevated)] bg-[var(--bg-surface)] shadow-xs">
                <AgentIcon brand={task.usedModel.brand} size={11} />
              </span>
            )}
          </div>
          <span className="relative z-[1] max-w-[104px] truncate text-[12px] font-bold tracking-tight text-[var(--ink)]">
            {task.title}
          </span>
        </div>

        <Handle
          id="out"
          type="source"
          position={Position.Right}
          style={{ right: 2, opacity: 0 }}
          className="!h-2 !w-2 !border-0"
        />
      </div>
    );
  }

  // 右侧圆润丝带条卡（复刻参考图右侧 Claude Opus / GPT-5 Codex / Gemini / DeepSeek 精致圆卡）
  const cardBody = (
    <div
      data-trust-zone={task.kind === "gate" ? true : undefined}
      style={{
        height: NODE_HEIGHT,
        borderColor: isRunning
          ? "transparent"
          : selected
            ? ribbon.accent
            : isReturned
              ? "var(--warn)"
              : "color-mix(in srgb, var(--line-strong) 72%, transparent)",
        boxShadow: selected
          ? `0 0 0 2px color-mix(in srgb, ${ribbon.accent} 24%, transparent), 0 18px 34px -18px ${ribbon.accent}60`
          : `0 10px 26px -18px rgba(15,23,42,0.22), 0 2px 6px rgba(15,23,42,0.035)`,
      }}
      className="relative z-[1] flex w-full items-center justify-between gap-3 overflow-hidden rounded-[17px] border bg-[var(--bg-elevated)] px-4 transition-transform duration-150 group-hover/node:translate-x-[1px]"
    >
      {/* 当前智能体专属丝带背景（克制柔光绸缎） */}
      <AgentSilkRibbon idSuffix={`pill-${task.id}`} ribbon={ribbon} subtle />

      {/* 左：裸品牌图标 / 角色图标（无多余小方盒） */}
      <div className="relative z-[1] flex shrink-0 items-center justify-center">
        {task.usedModel ? (
          <AgentIcon brand={task.usedModel.brand} size={22} />
        ) : (
          <KindBadgeIcon kind={task.kind} color={ribbon.accent} />
        )}
      </div>

      {/* 中：主标题 + 极简副行（负责人 · 模型 或 当前实时动作） */}
      <div className="relative z-[1] min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[13.5px] font-bold leading-tight tracking-tight text-[var(--ink)]">
            {task.title}
          </span>
        </div>
        <div
          className={cn(
            "mt-0.5 truncate text-[11px] leading-tight",
            isRunning ? "font-medium text-[var(--ink-2)]" : "text-[var(--ink-muted)]",
          )}
        >
          {subtitle}
        </div>
      </div>

      {/* 右：单枚精致状态圆点（已完成带勾 / 返工带回环 / 运行呼吸 / 静止纯色点） */}
      <div className="relative z-[1] flex shrink-0 items-center">
        {isDone ? (
          <span
            style={{ backgroundColor: ribbon.accent }}
            className="flex h-[18px] w-[18px] items-center justify-center rounded-full text-white shadow-xs"
            title="已通过"
          >
            <Check className="h-2.5 w-2.5 stroke-[3]" />
          </span>
        ) : isReturned ? (
          <span
            className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[var(--warn)] text-white shadow-xs"
            title="按反馈返工"
          >
            <RotateCcw className="h-2.5 w-2.5 stroke-[2.6]" />
          </span>
        ) : (
          <span
            style={{
              backgroundColor: ribbon.accent,
              boxShadow: isRunning ? `0 0 0 4px color-mix(in srgb, ${ribbon.accent} 22%, transparent)` : undefined,
            }}
            className={cn(
              "h-[9px] w-[9px] rounded-full transition-shadow",
              isRunning && "ax-pulse-dot",
            )}
            title={isRunning ? "执行中" : "待命"}
          />
        )}
      </div>

      {/* 运行中 / 返工 极细底部丝带进度条 */}
      {(isRunning || isReturned) && (
        <div className="absolute inset-x-3 bottom-0 h-[2px] overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            style={{
              width: isReturned ? "38%" : "64%",
              background: isReturned
                ? "var(--warn)"
                : `linear-gradient(90deg, ${ribbon.from}, ${ribbon.mid}, ${ribbon.to})`,
            }}
            className="h-full rounded-full"
          />
        </div>
      )}
    </div>
  );

  return (
    <div style={{ width: NODE_WIDTH, height: NODE_HEIGHT }} className="group/node relative">
      <Handle
        id="in"
        type="target"
        position={Position.Left}
        style={{ left: -4, opacity: 0 }}
        className="!h-2 !w-2 !border-0"
      />

      {isRunning ? (
        <div
          className="ax-node-running-ring"
          style={{ ...ringStyle, borderRadius: 18.5, padding: 1.5 }}
        >
          {cardBody}
        </div>
      ) : (
        cardBody
      )}

      <Handle
        id="out"
        type="source"
        position={Position.Right}
        style={{ right: -4, opacity: 0 }}
        className="!h-2 !w-2 !border-0"
      />

      <Handle
        id="loop-out"
        type="source"
        position={Position.Bottom}
        style={{ left: hasLoopSource && hasLoopTarget ? "34%" : "50%", bottom: -4, opacity: hasLoopSource ? 1 : 0 }}
        className="!h-[7px] !w-[7px] !rounded-full !border !border-[var(--bg-surface)] !bg-[var(--warn)] transition-opacity group-hover/node:!opacity-100"
      />
      <Handle
        id="loop-in"
        type="target"
        position={Position.Bottom}
        style={{ left: hasLoopSource && hasLoopTarget ? "66%" : "50%", bottom: -4, opacity: hasLoopTarget ? 1 : 0 }}
        className="!h-[7px] !w-[7px] !rounded-full !border !border-[var(--bg-surface)] !bg-[var(--warn)] transition-opacity group-hover/node:!opacity-100"
      />

      {onQuickAddChild && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onQuickAddChild(task.id);
          }}
          title="追加下游节点"
          className="nodrag nopan absolute -right-7 top-1/2 z-30 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border bg-[var(--bg-surface)] text-[var(--ink-muted)] opacity-0 shadow-sm transition-all hover:scale-110 hover:border-[var(--accent)] hover:text-[var(--accent)] group-hover/node:opacity-100"
        >
          <Plus className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

export const OrchestratorNodeCard = memo(OrchestratorNodeCardInner);
