import { memo, type CSSProperties } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { Check, Minus, RotateCcw } from "lucide-react";
import { AgentIcon } from "@/components/AgentAvatar";
import { getNodeRibbon } from "@/components/canvas/agentBrandTheme";
import type { OrchestratorTask } from "@/components/canvas/WorkflowNodes";
import { cn } from "@/lib/utils";

export interface SwarmOrbNodeData extends Record<string, unknown> {
  task: OrchestratorTask;
  selected: boolean;
  hasLoopSource?: boolean;
  hasLoopTarget?: boolean;
  /** 仅统计独占子节点（多分支汇聚的确认门不计入），避免叶节点挂无意义的折叠按钮 */
  childCount?: number;
  hiddenCount?: number;
  collapsed?: boolean;
  onToggleCollapse?: (taskId: string) => void;
}

export const ORB_NODE_WIDTH = 120;
export const ORB_NODE_HEIGHT = 98;

function getLiveActivityText(task: OrchestratorTask): string | null {
  if (task.activity) return task.activity;
  if (task.status === "claimed") {
    const step = task.progressSteps?.find((s) => s.state === "active")?.label;
    if (step) return step.length > 9 ? `${step.slice(0, 8)}…` : step;
    return task.detail.length > 9 ? `${task.detail.slice(0, 8)}…` : task.detail;
  }
  if (task.status === "returned") return "按反馈返工中";
  if (task.kind === "gate" && task.status === "open") return "等待人工放行";
  return null;
}

/**
 * 蜂群树圆头像节点（严格水平基线对齐）：
 * - 实时状态气泡采用 absolute 定位浮在头顶，绝不挤偏同行圆头像的垂直位置。
 * - 仅真正拥有独占子分支的组长节点才显示 - / +N 折叠按钮，画面极净。
 */
function SwarmOrbNodeInner({ data }: NodeProps<Node<SwarmOrbNodeData>>) {
  const {
    task,
    selected,
    hasLoopSource,
    hasLoopTarget,
    childCount = 0,
    hiddenCount = 0,
    collapsed = false,
    onToggleCollapse,
  } = data;

  const ribbon = getNodeRibbon(task.usedModel?.brand, task.kind);
  const isRunning = task.status === "claimed";
  const isDone = task.status === "done";
  const isReturned = task.status === "returned";
  const liveText = getLiveActivityText(task);

  const shortTitle =
    task.title.length > 7
      ? task.title
          .replace("核对 72h 过期与改文案", "改过期文案")
          .replace("独立分支回归评审", "回归评审")
          .replace("沉淀《发版手册 v24》", "归档手册")
          .replace("群聊指令触发", "指令入口")
          .replace("检索旧规范冲突", "查旧冲突")
          .replace("边界确认门", "确认门")
          .slice(0, 7)
      : task.title;

  const ringVars = {
    "--node-r1": ribbon.from,
    "--node-r2": ribbon.to,
  } as CSSProperties;

  return (
    <div
      style={{ width: ORB_NODE_WIDTH, height: ORB_NODE_HEIGHT }}
      title={`${task.title}\n${task.agentHandle}${task.usedModel ? ` · ${task.usedModel.label}` : ""}`}
      className="group/orb relative flex flex-col items-center justify-center select-none"
    >
      {/* 上方树连线入锚点 */}
      <Handle
        id="in"
        type="target"
        position={Position.Top}
        style={{ top: 2, opacity: 0 }}
        className="!h-2 !w-2 !border-0"
      />

      {/* 右侧回环发出 / 顶部回环进入 */}
      <Handle
        id="loop-out"
        type="source"
        position={Position.Right}
        style={{ right: 26, top: 48, opacity: hasLoopSource ? 1 : 0 }}
        className="!h-[7px] !w-[7px] !rounded-full !border !border-[var(--bg-surface)] !bg-[var(--warn)]"
      />
      <Handle
        id="loop-in"
        type="target"
        position={Position.Top}
        style={{ left: "50%", top: 2, opacity: hasLoopTarget ? 1 : 0 }}
        className="!h-[7px] !w-[7px] !rounded-full !border !border-[var(--bg-surface)] !bg-[var(--warn)]"
      />

      {/* 脱离文档流的实时动作气泡：浮在短标题上方，不透明底色避免下方连线透出干扰 */}
      {liveText && (
        <div
          style={{
            borderColor: isReturned
              ? "color-mix(in srgb, var(--warn) 50%, transparent)"
              : `color-mix(in srgb, ${ribbon.accent} 44%, transparent)`,
            boxShadow: `0 6px 18px -8px ${ribbon.accent}60`,
          }}
          className="pointer-events-none absolute -top-[18px] left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border bg-[var(--bg-surface)] px-2 py-[2.5px] text-[9.5px] font-medium leading-none text-[var(--ink)]"
        >
          <span
            style={{ backgroundColor: isReturned ? "var(--warn)" : ribbon.accent }}
            className="h-1.5 w-1.5 shrink-0 rounded-full ax-pulse-dot"
          />
          <span>{liveText}</span>
        </div>
      )}

      {/* 短标题（绝对齐平基线） */}
      <div
        className={cn(
          "relative z-[2] mb-1.5 max-w-[108px] truncate rounded-full bg-[var(--bg-canvas)]/90 px-1.5 py-[1px] text-center text-[10.5px] leading-none tracking-tight transition-colors",
          selected ? "font-bold text-[var(--ink)]" : "font-medium text-[var(--ink-2)] group-hover/orb:text-[var(--ink)]",
        )}
      >
        {shortTitle}
      </div>

      {/* 中心圆形头像 + 模型丝带外环 + 右下角模型角标 */}
      <div className="relative flex items-center justify-center">
        <div
          style={
            isRunning
              ? {
                  ...ringVars,
                  background: `conic-gradient(from 0deg, ${ribbon.from}, ${ribbon.mid}, ${ribbon.to}, transparent 72%, ${ribbon.from})`,
                }
              : {
                  background: selected
                    ? `linear-gradient(135deg, ${ribbon.from}, ${ribbon.mid}, ${ribbon.to})`
                    : isReturned
                      ? "var(--warn)"
                      : `color-mix(in srgb, ${ribbon.accent} 52%, transparent)`,
                }
          }
          className={cn(
            "flex h-[54px] w-[54px] items-center justify-center rounded-full p-[2.5px] transition-transform duration-150 group-hover/orb:scale-105",
            isRunning && "animate-[ax-orbit-spin_2.2s_linear_infinite]",
            selected && "shadow-[0_0_0_4px_var(--accent-soft)]",
          )}
        >
          <div className="h-full w-full rounded-full bg-[var(--bg-canvas)] p-[1.5px]">
            <div
              style={{ backgroundColor: task.ownerHue }}
              className={cn(
                "flex h-full w-full items-center justify-center rounded-full text-[16px] font-bold text-white",
                isRunning && "animate-[ax-orbit-spin_2.2s_linear_infinite_reverse]",
              )}
            >
              {task.ownerInitial}
            </div>
          </div>
        </div>

        {isDone && (
          <span className="absolute -left-0.5 top-0 flex h-[16px] w-[16px] items-center justify-center rounded-full border-2 border-[var(--bg-canvas)] bg-[var(--signal)] text-white shadow-xs">
            <Check className="h-2.5 w-2.5 stroke-[3]" />
          </span>
        )}
        {isReturned && (
          <span className="absolute -left-0.5 top-0 flex h-[16px] w-[16px] items-center justify-center rounded-full border-2 border-[var(--bg-canvas)] bg-[var(--warn)] text-white shadow-xs">
            <RotateCcw className="h-2.5 w-2.5 stroke-[2.6]" />
          </span>
        )}

        {task.usedModel && (
          <span
            style={{ borderColor: `color-mix(in srgb, ${ribbon.accent} 45%, var(--bg-surface))` }}
            className="absolute -bottom-0.5 -right-0.5 flex h-[20px] w-[20px] items-center justify-center rounded-full border-[1.5px] bg-[var(--bg-surface)] shadow-sm"
            title={task.usedModel.label}
          >
            <AgentIcon brand={task.usedModel.brand} size={12} />
          </span>
        )}

        {task.usedModel && (
          <span className="pointer-events-none absolute left-1/2 top-full z-30 mt-2.5 -translate-x-1/2 whitespace-nowrap rounded-full border bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink)] opacity-0 shadow-sm transition-opacity group-hover/orb:opacity-100">
            {task.usedModel.label}
          </span>
        )}
      </div>

      {/* 底部：仅独占分支父节点显示折叠按钮，叶节点安静显示轻 handle */}
      <div className="mt-1.5 flex h-[15px] items-center justify-center">
        {childCount > 0 && onToggleCollapse ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse(task.id);
            }}
            className={cn(
              "nodrag nopan inline-flex h-[15px] items-center gap-0.5 rounded-full border px-1.5 font-mono text-[9.5px] font-semibold transition-colors",
              collapsed
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                : "bg-[var(--bg-surface)]/90 text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]",
            )}
            title={collapsed ? `展开 ${hiddenCount} 个下级智能体` : "收起下级分支"}
          >
            {collapsed ? `+${hiddenCount}` : <Minus className="h-2.5 w-2.5" />}
          </button>
        ) : (
          <span className="max-w-[100px] truncate font-mono text-[9px] text-[var(--ink-muted)]/75">
            {task.agentHandle}
          </span>
        )}
      </div>

      {/* 下方树连线出锚点 */}
      <Handle
        id="out"
        type="source"
        position={Position.Bottom}
        style={{ bottom: 0, opacity: 0 }}
        className="!h-2 !w-2 !border-0"
      />
    </div>
  );
}

export const SwarmOrbNode = memo(SwarmOrbNodeInner);
