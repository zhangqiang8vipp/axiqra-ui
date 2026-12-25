import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { motion } from "motion/react";
import { ListTree } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TocHeading {
  id: string;
  level: number;
  text: string;
}

/** 统一标题 slug 生成器（确保 Markdown DOM id 与目录跳转 100% 一致） */
export function slugifyHeading(raw: string, index: number): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[`*_~[\]()]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 48);
  return `h-${cleaned || "sec"}-${index}`;
}

export function extractMarkdownHeadings(markdown: string): TocHeading[] {
  const items: TocHeading[] = [];
  let inFence = false;
  let idx = 0;
  for (const rawLine of markdown.split("\n")) {
    const line = rawLine.trim();
    if (line.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(/^(#{1,3})\s+(.+)$/);
    if (m) {
      const text = m[2].replace(/[`*_~]/g, "").trim();
      items.push({ id: slugifyHeading(text, idx), level: m[1].length, text });
      idx += 1;
    }
  }
  return items;
}

/**
 * 可点击目录大纲（带阅读进度条 + 实时滚动高亮 scroll-spy + 丝滑锚点跳转）。
 * 可直接嵌入 KnowledgeBase 右侧栏，或 PreviewPage 悬浮大纲栏。
 */
export function DocTocRail({
  markdown,
  scrollContainerRef,
  layoutId = "doc-toc-active",
  className,
  onAfterJump,
}: {
  markdown: string;
  /** 滚动容器 ref；不传则监听 window 滚动 */
  scrollContainerRef?: RefObject<HTMLElement | null>;
  layoutId?: string;
  className?: string;
  onAfterJump?: () => void;
}) {
  const headings = useMemo(() => extractMarkdownHeadings(markdown), [markdown]);
  const [activeId, setActiveId] = useState<string>("");
  const [progress, setProgress] = useState<number>(0);
  const lockRef = useRef<number>(0);

  useEffect(() => {
    if (headings.length > 0) setActiveId(headings[0].id);
  }, [headings]);

  useEffect(() => {
    const container = scrollContainerRef?.current ?? null;
    const target: EventTarget = container ?? window;

    const update = () => {
      const scrollTop = container ? container.scrollTop : window.scrollY;
      const maxScroll = container
        ? Math.max(1, container.scrollHeight - container.clientHeight)
        : Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setProgress(Math.min(100, Math.max(0, Math.round((scrollTop / maxScroll) * 100))));

      if (Date.now() < lockRef.current || headings.length === 0) return;

      const baseTop = container ? container.getBoundingClientRect().top : 0;
      let current = headings[0].id;
      for (const h of headings) {
        const el = document.getElementById(h.id);
        if (!el) continue;
        const offset = el.getBoundingClientRect().top - baseTop;
        if (offset <= 128) current = h.id;
      }
      setActiveId(current);
    };

    update();
    target.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      target.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [headings, scrollContainerRef]);

  const handleJump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setActiveId(id);
    lockRef.current = Date.now() + 700;
    const container = scrollContainerRef?.current;
    if (container) {
      const top =
        el.getBoundingClientRect().top -
        container.getBoundingClientRect().top +
        container.scrollTop -
        28;
      container.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    } else {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    onAfterJump?.();
  };

  if (headings.length === 0) {
    return (
      <div className={cn("text-[12px] text-[var(--ink-muted)]", className)}>
        暂无标题大纲
      </div>
    );
  }

  return (
    <nav aria-label="本文目录" className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--ink-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <ListTree className="h-3.5 w-3.5" />
          目录大纲
        </span>
        <span className="font-mono text-[10px] tabular-nums">{progress}%</span>
      </div>

      {/* 极细丝带阅读进度条 */}
      <div className="h-[2px] w-full overflow-hidden rounded-full bg-[var(--line)]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#d96b43] via-[#4f6ef7] to-[#0d9488] transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      <ul className="relative space-y-0.5">
        {headings.map((h) => {
          const active = activeId === h.id;
          return (
            <li key={h.id}>
              <button
                type="button"
                onClick={() => handleJump(h.id)}
                style={{ paddingLeft: `${12 + Math.max(0, h.level - 1) * 12}px` }}
                className={cn(
                  "relative flex w-full items-center rounded-lg py-1.5 pr-2 text-left text-[12px] leading-snug transition-colors",
                  active
                    ? "bg-[var(--accent-soft)]/70 font-semibold text-[var(--accent-ink)]"
                    : "text-[var(--ink-2)] hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--ink)]",
                )}
              >
                {active && (
                  <motion.span
                    layoutId={layoutId}
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    className="absolute bottom-1.5 left-0 top-1.5 w-[2.5px] rounded-full bg-[var(--accent)]"
                  />
                )}
                <span className="truncate">{h.text}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
