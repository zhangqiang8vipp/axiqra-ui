import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";

/** 基于 @radix-ui/react-switch 的标准无障碍开关组件。 */
export function Switch({
  checked,
  onCheckedChange,
  ariaLabel,
  className,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <SwitchPrimitive.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={ariaLabel}
      className={cn(
        "relative inline-flex h-[22px] w-[40px] shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/30 data-[state=checked]:bg-[var(--accent)] data-[state=unchecked]:border-[var(--line-strong)] data-[state=unchecked]:bg-[var(--bg-subtle)]",
        className,
      )}
    >
      <SwitchPrimitive.Thumb className="pointer-events-none block h-[18px] w-[18px] translate-x-[1px] rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-[19px]" />
    </SwitchPrimitive.Root>
  );
}
