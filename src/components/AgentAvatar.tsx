import { Claude, DeepSeek, Gemini, OpenAI } from "@lobehub/icons";
import { BookMarked, CheckCircle2, Sparkles } from "lucide-react";
import type { AgentBrand, ProtocolKind, RuntimeKind } from "@/data/mockData";
import { cn } from "@/lib/utils";

const BRAND_LABELS: Record<AgentBrand, string> = {
  claude: "Claude",
  openai: "Codex / OpenAI",
  gemini: "Gemini",
  deepseek: "DeepSeek",
  curator: "知识整理",
  tester: "校验",
  sweeper: "清理",
};

export function getAgentLabel(brand: AgentBrand): string {
  return BRAND_LABELS[brand];
}

/** 渲染模型品牌 SVG 图标（@lobehub/icons）。 */
export function AgentIcon({ brand, size = 18 }: { brand: AgentBrand; size?: number }) {
  switch (brand) {
    case "claude":
      return <Claude.Color size={size} />;
    case "openai":
      return <OpenAI size={size} />;
    case "gemini":
      return <Gemini.Color size={size} />;
    case "deepseek":
      return <DeepSeek.Color size={size} />;
    case "curator":
      return <BookMarked style={{ width: size, height: size }} className="text-[var(--signal)]" />;
    case "tester":
      return <CheckCircle2 style={{ width: size, height: size }} className="text-[var(--accent)]" />;
    case "sweeper":
      return <Sparkles style={{ width: size, height: size }} className="text-[var(--warn)]" />;
  }
}

/**
 * 统一头像形态：纯净圆形头像 + 右下角 1 个智能体/模型 SVG 角标。
 * 不再在左上角叠加圆点遮挡文字，保持极简清晰。
 */
export function MemberWithAgentsAvatar({
  initials,
  hue,
  modelBrand,
  agents = [],
  size = 38,
  online: _online,
  className,
}: {
  initials: string;
  hue: string;
  modelBrand?: AgentBrand;
  agents?: AgentBrand[];
  agentCount?: number;
  maxBadges?: number;
  size?: number;
  /** 保留可选属性以兼容旧调用处，不再渲染遮挡字符的左上角绿点 */
  online?: boolean;
  className?: string;
}) {
  const badgeBrand = modelBrand ?? agents[0];
  const badgeSize = size <= 24 ? Math.max(10, Math.round(size * 0.44)) : Math.max(14, Math.round(size * 0.4));
  const iconSize = Math.max(7, Math.round(badgeSize * 0.68));

  return (
    <div className={cn("relative inline-flex shrink-0", className)} style={{ width: size, height: size }}>
      <div
        style={{ width: size, height: size, backgroundColor: hue, fontSize: Math.round(size * 0.4) }}
        className="flex items-center justify-center rounded-full pb-[1px] font-semibold text-white select-none"
      >
        {initials}
      </div>

      {badgeBrand && (
        <span
          style={{ width: badgeSize, height: badgeSize }}
          className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full border border-[var(--bg-surface)] bg-[var(--bg-elevated)] shadow-xs"
          title={BRAND_LABELS[badgeBrand]}
        >
          <AgentIcon brand={badgeBrand} size={iconSize} />
        </span>
      )}
    </div>
  );
}

export function AgentInstanceAvatar({
  ownerInitial,
  ownerHue,
  modelBrand,
  size = 38,
  className,
}: {
  ownerInitial: string;
  ownerHue: string;
  runtime?: RuntimeKind;
  modelBrand: AgentBrand;
  size?: number;
  online?: boolean;
  className?: string;
}) {
  return (
    <MemberWithAgentsAvatar
      initials={ownerInitial}
      hue={ownerHue}
      modelBrand={modelBrand}
      size={size}
      className={className}
    />
  );
}

/** 轻量协议小标签（仅开发者详情使用）。 */
export function ProtocolTag({ protocol }: { protocol: ProtocolKind }) {
  const tone: Record<ProtocolKind, string> = {
    ACP: "bg-[var(--accent-soft)] text-[var(--accent-ink)] border-[var(--accent)]/20",
    MCP: "bg-[var(--signal-soft)] text-[var(--signal-ink)] border-[var(--signal)]/20",
    A2A: "bg-[var(--warn-soft)] text-[var(--warn)] border-[var(--warn)]/25",
  };
  return (
    <span className={cn("inline-flex items-center rounded border px-1.5 py-0.2 font-mono text-[10px] font-semibold", tone[protocol])}>
      {protocol}
    </span>
  );
}
