import { useEffect, useRef } from "react";
import { Streamdown } from "streamdown";
import { code } from "@streamdown/code";
import { math } from "@streamdown/math";
import { mermaid } from "@streamdown/mermaid";
import { slugifyHeading } from "@/components/DocTocRail";
import { cn } from "@/lib/utils";

const PLUGINS = { code, mermaid, math };

/**
 * 统一 Markdown 渲染器（vercel/streamdown）：
 * 集成 Shiki 代码高亮、Mermaid 流程图、KaTeX 公式、GFM 表格，
 * 并自动为 H1/H2/H3 注入稳定锚点 id 与 scroll-margin-top，供目录大纲一键平滑跳转。
 */
export function Markdown({
  children,
  streaming = false,
  serif = false,
  className,
}: {
  children: string;
  streaming?: boolean;
  serif?: boolean;
  className?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const assign = () => {
      const nodes = root.querySelectorAll("h1, h2, h3");
      nodes.forEach((el, idx) => {
        const text = el.textContent ?? "";
        el.id = slugifyHeading(text, idx);
        el.classList.add("scroll-mt-20");
      });
    };
    assign();
    const t = window.setTimeout(assign, 80);
    return () => window.clearTimeout(t);
  }, [children, streaming]);

  return (
    <div ref={rootRef} className={cn("ax-md", serif && "ax-prose-serif", className)}>
      <Streamdown
        plugins={PLUGINS}
        isAnimating={streaming}
        animated={streaming}
        mode={streaming ? "streaming" : "static"}
      >
        {children}
      </Streamdown>
    </div>
  );
}
