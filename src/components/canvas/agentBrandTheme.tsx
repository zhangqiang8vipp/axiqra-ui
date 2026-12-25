import type { ModelBrand } from "@/data/mockData";

export interface RibbonTheme {
  label: string;
  /** 丝带主色（用于边框高亮、图标底块、进度条） */
  accent: string;
  /** 丝带渐变三色（用于 SVG 绸缎曲线与顶部细丝带） */
  from: string;
  mid: string;
  to: string;
  /** 卡片头栏与背景极淡着色 */
  wash: string;
}

/** 每个模型/角色专属的丝带配色，让一眼就能分辨当前智能体由哪个模型驱动 */
export const MODEL_RIBBONS: Record<ModelBrand, RibbonTheme> = {
  claude: {
    label: "Claude",
    accent: "#d96b43",
    from: "#f4a261",
    mid: "#e06d44",
    to: "#c44d34",
    wash: "rgba(224, 109, 68, 0.09)",
  },
  openai: {
    label: "Codex",
    accent: "#0d9488",
    from: "#2dd4bf",
    mid: "#0d9488",
    to: "#334155",
    wash: "rgba(13, 148, 136, 0.09)",
  },
  gemini: {
    label: "Gemini",
    accent: "#4f6ef7",
    from: "#38bdf8",
    mid: "#6366f1",
    to: "#a855f7",
    wash: "rgba(99, 102, 241, 0.09)",
  },
  deepseek: {
    label: "DeepSeek",
    accent: "#2563eb",
    from: "#60a5fa",
    mid: "#3b82f6",
    to: "#4f46e5",
    wash: "rgba(59, 130, 246, 0.09)",
  },
};

export const FALLBACK_RIBBONS: Record<"trigger" | "gate" | "archive" | "default", RibbonTheme> = {
  trigger: {
    label: "入口",
    accent: "#64748b",
    from: "#94a3b8",
    mid: "#64748b",
    to: "#475569",
    wash: "rgba(100, 116, 139, 0.08)",
  },
  gate: {
    label: "人工确认",
    accent: "#c26d0a",
    from: "#fbbf24",
    mid: "#d97706",
    to: "#b45309",
    wash: "rgba(217, 119, 6, 0.08)",
  },
  archive: {
    label: "归档",
    accent: "#059669",
    from: "#34d399",
    mid: "#059669",
    to: "#0d9488",
    wash: "rgba(5, 150, 105, 0.08)",
  },
  default: {
    label: "智能体",
    accent: "#2563eb",
    from: "#60a5fa",
    mid: "#2563eb",
    to: "#6366f1",
    wash: "rgba(37, 99, 235, 0.08)",
  },
};

export function getNodeRibbon(
  modelBrand: ModelBrand | undefined,
  kind: "trigger" | "agent" | "review" | "gate" | "archive",
): RibbonTheme {
  if (modelBrand) return MODEL_RIBBONS[modelBrand];
  if (kind === "trigger") return FALLBACK_RIBBONS.trigger;
  if (kind === "gate") return FALLBACK_RIBBONS.gate;
  if (kind === "archive") return FALLBACK_RIBBONS.archive;
  return FALLBACK_RIBBONS.default;
}

export interface NodeProgressStep {
  label: string;
  state: "done" | "active" | "pending";
}

export interface NodeAgentMessage {
  id: string;
  senderHandle: string;
  senderName: string;
  senderInitial: string;
  senderHue: string;
  brand?: ModelBrand;
  time: string;
  text: string;
  tag?: "指令" | "回环" | "产物" | "确认";
}

export interface LiveRoomMessage {
  id: string;
  senderName: string;
  senderInitial: string;
  senderHue: string;
  agentHandle?: string;
  brand?: ModelBrand;
  isSelf?: boolean;
  time: string;
  text: string;
}

/** 轻量丝带 SVG 背景：柔和绸缎感双曲线 + 极淡渐变光带，零模糊开销且不干扰文字 */
export function AgentSilkRibbon({
  idSuffix,
  ribbon,
  subtle = false,
}: {
  idSuffix: string;
  ribbon: RibbonTheme;
  subtle?: boolean;
}) {
  const gradId = `ax-silk-${idSuffix.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const gradId2 = `${gradId}-b`;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 260 120"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ opacity: subtle ? 0.52 : 0.86 }}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={ribbon.from} stopOpacity="0.22" />
          <stop offset="50%" stopColor={ribbon.mid} stopOpacity="0.16" />
          <stop offset="100%" stopColor={ribbon.to} stopOpacity="0.03" />
        </linearGradient>
        <linearGradient id={gradId2} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={ribbon.to} stopOpacity="0.2" />
          <stop offset="60%" stopColor={ribbon.mid} stopOpacity="0.08" />
          <stop offset="100%" stopColor={ribbon.from} stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* 主绸缎弧带（斜向轻扫右上到左下，避开左下角主文字） */}
      <path
        d="M 110 -10 C 165 18, 195 55, 270 30 L 270 -10 Z"
        fill={`url(#${gradId})`}
      />
      <path
        d="M 62 -6 C 145 36, 178 14, 270 56 L 270 84 C 176 42, 134 62, 52 20 Z"
        fill={`url(#${gradId2})`}
      />
      <path
        d="M 88 122 C 154 78, 206 98, 270 68 L 270 124 Z"
        fill={`url(#${gradId})`}
      />
      {/* 一缕极细亮丝高光 */}
      <path
        d="M 78 -4 C 150 32, 186 12, 266 50"
        fill="none"
        stroke={ribbon.mid}
        strokeOpacity="0.24"
        strokeWidth="1.2"
      />
    </svg>
  );
}
