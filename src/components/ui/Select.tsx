import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { AgentIcon } from "@/components/AgentAvatar";
import { getModelOption } from "@/data/mockData";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  desc?: string;
  icon?: ReactNode;
}

/**
 * 基于 @radix-ui/react-select 的标准下拉选择组件。
 * 使用 Portal 弹出，避免被容器 overflow 或 ReactFlow 节点裁切，支持键盘方向键与主题跟随。
 */
export function Select({
  value,
  onValueChange,
  options,
  placeholder = "请选择",
  size = "sm",
  className,
  contentClassName,
  ariaLabel,
  prefix,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  size?: "xs" | "sm";
  className?: string;
  contentClassName?: string;
  ariaLabel?: string;
  prefix?: ReactNode;
}) {
  const current = options.find((o) => o.value === value);

  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange}>
      <SelectPrimitive.Trigger
        aria-label={ariaLabel}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className={cn(
          "nodrag inline-flex items-center justify-between gap-1.5 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--line-strong)] focus-visible:border-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]/20 data-[state=open]:border-[var(--accent)]",
          size === "xs" ? "h-[24px] px-2 text-[11px]" : "h-[30px] px-2.5 text-[12px]",
          className,
        )}
      >
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          {prefix}
          {current?.icon && <span className="flex shrink-0 items-center">{current.icon}</span>}
          <SelectPrimitive.Value placeholder={placeholder}>
            <span className="truncate">{current?.label ?? placeholder}</span>
          </SelectPrimitive.Value>
        </span>
        <SelectPrimitive.Icon asChild>
          <ChevronDown className={cn("shrink-0 text-[var(--ink-muted)]", size === "xs" ? "h-3 w-3" : "h-3.5 w-3.5")} />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={5}
          align="start"
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "z-[120] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-[var(--radius-md)] border bg-[var(--bg-surface)] p-1 text-[var(--ink)] shadow-[var(--shadow-float)]",
            contentClassName,
          )}
          data-trust-zone
        >
          <SelectPrimitive.Viewport className="max-h-[260px] space-y-0.5">
            {options.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={opt.value}
                className="relative flex cursor-pointer select-none items-center justify-between gap-3 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-[12px] outline-none transition-colors data-[highlighted]:bg-[var(--accent-soft)] data-[highlighted]:text-[var(--accent-ink)] data-[state=checked]:font-semibold"
              >
                <span className="flex min-w-0 items-center gap-2">
                  {opt.icon && <span className="flex shrink-0 items-center">{opt.icon}</span>}
                  <span className="min-w-0">
                    <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                    {opt.desc && <span className="block text-[10.5px] font-normal text-[var(--ink-muted)]">{opt.desc}</span>}
                  </span>
                </span>
                <SelectPrimitive.ItemIndicator className="shrink-0 text-[var(--accent)]">
                  <Check className="h-3.5 w-3.5" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

/** 带真实模型品牌 SVG 图标（@lobehub/icons）的标准模型选择下拉框。 */
export function ModelSelect({
  value,
  modelIds,
  onChange,
  includeAuto = false,
  size = "xs",
  className,
  ariaLabel = "选择模型",
}: {
  value: string;
  modelIds: string[];
  onChange: (modelId: string) => void;
  includeAuto?: boolean;
  size?: "xs" | "sm";
  className?: string;
  ariaLabel?: string;
}) {
  const options: SelectOption[] = [];
  if (includeAuto) {
    options.push({ value: "auto", label: "跟随节点默认", desc: "使用对方当前已选模型" });
  }
  for (const id of modelIds) {
    const m = getModelOption(id);
    options.push({
      value: m.id,
      label: m.label,
      icon: <AgentIcon brand={m.brand} size={14} />,
    });
  }

  return (
    <Select
      value={value}
      onValueChange={onChange}
      options={options}
      size={size}
      className={className}
      contentClassName="min-w-[176px]"
      ariaLabel={ariaLabel}
    />
  );
}
