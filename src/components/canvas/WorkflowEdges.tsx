import {
  BaseEdge,
  EdgeLabelRenderer,
  Position,
  getBezierPath,
  type Edge,
  type EdgeProps,
} from "@xyflow/react";
import { Plus, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export interface WorkflowEdgeData extends Record<string, unknown> {
  isLoop?: boolean;
  orientation?: "LR" | "TB";
  loopDepth?: number;
  /** TB 模式下整棵树最右节点右边缘 X 坐标，确保回环弧线彻底绕出树体右侧外缘 */
  outerRightX?: number;
  /** 详情卡丝带渐变起止色（复刻 Landing 英雄卡片彩色 Bezier 光束） */
  ribbonFrom?: string;
  ribbonTo?: string;
  label?: string;
  state?: "idle" | "active" | "done" | "returning" | "blocked";
  onInsertBetween?: (source: string, target: string) => void;
  onSelectLoop?: (edgeId: string) => void;
}

const STATE_STROKE: Record<NonNullable<WorkflowEdgeData["state"]>, string> = {
  idle: "var(--line-strong)",
  blocked: "var(--line-strong)",
  active: "var(--accent)",
  done: "var(--signal)",
  returning: "var(--warn)",
};

/**
 * 正向正交圆角连线（同时兼容 LR 详情卡与 TB 蜂群树两种布局方向）。
 */
export function ForwardEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps<Edge<WorkflowEdgeData>>) {
  const isVertical = sourcePosition === Position.Bottom || data?.orientation === "TB";
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    curvature: isVertical ? 0.48 : 0.42,
  });

  const state = data?.state ?? "idle";
  const stroke = STATE_STROKE[state];
  const isActive = state === "active";
  const isDone = state === "done";
  const hasRibbon = Boolean(data?.ribbonFrom && data?.ribbonTo);
  const gradId = `ax-edge-grad-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const endColor = data?.ribbonTo ?? stroke;
  const strokeWidth = hasRibbon ? (isActive ? 2.1 : isDone ? 1.7 : 1.35) : isActive ? 1.9 : isDone ? 1.6 : 1.3;

  return (
    <g className="group/edge">
      {hasRibbon && (
        <defs>
          {/* 必须用 userSpaceOnUse：纯水平/垂直连线宽或高为 0，objectBoundingBox 会跳过绘制 */}
          <linearGradient
            id={gradId}
            gradientUnits="userSpaceOnUse"
            x1={sourceX}
            y1={sourceY}
            x2={targetX}
            y2={targetY}
          >
            <stop offset="0%" stopColor={data?.ribbonFrom} stopOpacity="0.62" />
            <stop offset="100%" stopColor={data?.ribbonTo} stopOpacity={state === "blocked" ? "0.4" : "0.94"} />
          </linearGradient>
        </defs>
      )}
      <path d={edgePath} fill="none" stroke="transparent" strokeWidth={16} />
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: hasRibbon ? `url(#${gradId})` : stroke,
          strokeWidth,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          opacity: state === "blocked" ? (hasRibbon ? 0.5 : 0.45) : 0.94,
          transition: "stroke 220ms ease, stroke-width 220ms ease, opacity 220ms ease",
        }}
      />

      {/* 精致丝带圆点收口（LR / TB 均干净柔顺） */}
      <circle
        cx={isVertical ? targetX : targetX - 2}
        cy={isVertical ? targetY - 1 : targetY}
        r={isActive ? 3.5 : 3.1}
        fill={endColor}
        style={{ opacity: state === "blocked" ? 0.48 : 0.95 }}
      />

      {/* 活跃丝带：仅真正运行中/待流转的分支显示丝滑流光 */}
      {isActive && hasRibbon ? (
        <path
          d={edgePath}
          fill="none"
          stroke={endColor}
          strokeWidth={isVertical ? 2.1 : 2}
          strokeDasharray={isVertical ? "7 15" : "6 14"}
          strokeLinecap="round"
          className="ax-beam opacity-85"
        />
      ) : isActive ? (
        <g>
          <circle r={4} fill="var(--accent)" opacity={0.22}>
            <animateMotion dur="1.6s" repeatCount="indefinite" path={edgePath} />
          </circle>
          <circle r={2.3} fill="var(--accent)">
            <animateMotion dur="1.6s" repeatCount="indefinite" path={edgePath} />
          </circle>
        </g>
      ) : null}

      {!isVertical && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: "all",
            }}
            className="nodrag nopan flex items-center gap-1"
          >
            {data?.onInsertBetween && (
              <button
                type="button"
                onClick={() => data.onInsertBetween?.(source, target)}
                title="在此处插入智能体步骤"
                className="flex h-5 w-5 items-center justify-center rounded-full border bg-[var(--bg-surface)] text-[var(--ink-muted)] opacity-0 shadow-sm transition-all hover:scale-110 hover:border-[var(--accent)] hover:text-[var(--accent)] group-hover/edge:opacity-100 focus:opacity-100"
              >
                <Plus className="h-3 w-3" />
              </button>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </g>
  );
}

/**
 * 回环 / 往回调用弧线：
 * - LR 模式：沿卡片下方轨道绕行。
 * - TB 蜂群树模式：沿右侧竖向轨道绕行返回上级节点，绝不穿过子树枝干。
 */
export function LoopbackEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
}: EdgeProps<Edge<WorkflowEdgeData>>) {
  const isVertical = data?.orientation === "TB";
  const depth = data?.loopDepth ?? 0;
  const isReturning = data?.state === "returning";

  let edgePath = "";
  let labelX = 0;
  let labelY = 0;
  let arrowPoints = "";

  if (isVertical) {
    const baseRight = Math.max(sourceX, targetX, data?.outerRightX ?? 0);
    const rightX = baseRight + 42 + depth * 36;
    const r = 16;
    // 上方干净走廊：先绕至树最右侧外缘，再沿目标行上方空白带向左返回，绝不横穿中间同级圆头像
    const topCorridorY = targetY - 24;
    const entryX = targetX;
    const entryY = targetY - 3;
    edgePath = [
      `M ${sourceX} ${sourceY}`,
      `L ${rightX - r} ${sourceY}`,
      `Q ${rightX} ${sourceY} ${rightX} ${sourceY - r}`,
      `L ${rightX} ${topCorridorY + r}`,
      `Q ${rightX} ${topCorridorY} ${rightX - r} ${topCorridorY}`,
      `L ${entryX + 12} ${topCorridorY}`,
      `Q ${entryX} ${topCorridorY} ${entryX} ${topCorridorY + 12}`,
      `L ${entryX} ${entryY}`,
    ].join(" ");
    labelX = rightX;
    labelY = (sourceY + topCorridorY) / 2;
    arrowPoints = `${entryX},${entryY + 3} ${entryX - 3.6},${entryY - 4} ${entryX + 3.6},${entryY - 4}`;
  } else {
    const drop = 68 + depth * 44;
    const bottomY = Math.max(sourceY, targetY) + drop;
    const r = 20;
    const dir = sourceX >= targetX ? -1 : 1;
    edgePath =
      Math.abs(sourceX - targetX) < 40
        ? `M ${sourceX} ${sourceY} C ${sourceX + 48} ${sourceY + 68}, ${targetX - 48} ${targetY + 68}, ${targetX} ${targetY}`
        : [
            `M ${sourceX} ${sourceY}`,
            `L ${sourceX} ${bottomY - r}`,
            `Q ${sourceX} ${bottomY} ${sourceX + dir * r} ${bottomY}`,
            `L ${targetX - dir * r} ${bottomY}`,
            `Q ${targetX} ${bottomY} ${targetX} ${bottomY - r}`,
            `L ${targetX} ${targetY + 4}`,
          ].join(" ");
    labelX = (sourceX + targetX) / 2;
    labelY = bottomY;
    arrowPoints = `${targetX},${targetY + 1} ${targetX - 4},${targetY + 8} ${targetX + 4},${targetY + 8}`;
  }

  const stroke = isReturning
    ? "var(--warn)"
    : "color-mix(in srgb, var(--warn) 62%, var(--line-strong))";

  return (
    <g>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke,
          strokeWidth: isReturning ? 2.1 : 1.5,
          strokeDasharray: "5 4",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          opacity: isReturning ? 1 : 0.8,
          transition: "stroke 220ms ease, stroke-width 220ms ease",
        }}
      />

      <polygon points={arrowPoints} fill={stroke} />

      {isReturning && (
        <g>
          <circle r={5} fill="var(--warn)" opacity={0.24}>
            <animateMotion dur="1.35s" repeatCount="indefinite" path={edgePath} />
          </circle>
          <circle r={2.8} fill="var(--warn)">
            <animateMotion dur="1.35s" repeatCount="indefinite" path={edgePath} />
          </circle>
        </g>
      )}

      <EdgeLabelRenderer>
        <button
          type="button"
          onClick={() => data?.onSelectLoop?.(id)}
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: "all",
          }}
          className={cn(
            "nodrag nopan inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold shadow-xs transition-all hover:scale-105 whitespace-nowrap",
            isReturning
              ? "border-[var(--warn)] bg-[var(--warn-soft)] text-[var(--warn)]"
              : "border-[var(--warn)]/40 bg-[var(--bg-surface)] text-[var(--warn)]",
          )}
        >
          <RotateCcw className={cn("h-2.5 w-2.5", isReturning && "animate-spin")} style={{ animationDuration: "2.4s" }} />
          {data?.label ?? "往回调用"}
        </button>
      </EdgeLabelRenderer>
    </g>
  );
}
