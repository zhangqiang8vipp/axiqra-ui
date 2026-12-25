import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Code2,
  Heading1,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/utils";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderInline(md: string): string {
  return escapeHtml(md)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

function parseTableBlock(lines: string[]): string | null {
  if (lines.length < 2) return null;
  if (!lines[0].includes("|") || !/^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[1])) return null;
  const splitRow = (line: string) =>
    line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());
  const head = splitRow(lines[0]);
  const rows = lines.slice(2).filter((l) => l.includes("|")).map(splitRow);
  const thead = `<thead><tr>${head.map((c) => `<th>${renderInline(c)}</th>`).join("")}</tr></thead>`;
  const tbody = `<tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join("")}</tr>`)
    .join("")}</tbody>`;
  return `<table>${thead}${tbody}</table>`;
}

/** 将演示用 Markdown 转为 Tiptap 初始 HTML 片段（支持标题、行内加粗/斜体/代码、列表、引用、代码块与 GFM 表格）。 */
function markdownToInitialHtml(md: string): string {
  return md
    .split(/\n{2,}/)
    .map((block) => {
      const t = block.trim();
      if (!t) return "";
      if (t.startsWith("```")) {
        const inner = t.replace(/^```[^\n]*\n?/, "").replace(/\n?```$/, "");
        return `<pre><code>${escapeHtml(inner)}</code></pre>`;
      }
      const lines = t.split("\n");
      const tableHtml = parseTableBlock(lines);
      if (tableHtml) return tableHtml;
      if (t.startsWith("### ")) return `<h3>${renderInline(t.slice(4))}</h3>`;
      if (t.startsWith("## ")) return `<h2>${renderInline(t.slice(3))}</h2>`;
      if (t.startsWith("# ")) return `<h1>${renderInline(t.slice(2))}</h1>`;
      if (lines.every((l) => /^>\s?/.test(l.trim()))) {
        return `<blockquote><p>${lines.map((l) => renderInline(l.trim().replace(/^>\s?/, ""))).join("<br/>")}</p></blockquote>`;
      }
      if (lines.every((l) => /^[-*]\s+/.test(l.trim()))) {
        return `<ul>${lines
          .map((l) => `<li>${renderInline(l.trim().replace(/^[-*]\s+/, ""))}</li>`)
          .join("")}</ul>`;
      }
      if (lines.every((l) => /^\d+\.\s+/.test(l.trim()))) {
        return `<ol>${lines
          .map((l) => `<li>${renderInline(l.trim().replace(/^\d+\.\s+/, ""))}</li>`)
          .join("")}</ol>`;
      }
      return `<p>${lines.map((l) => renderInline(l)).join("<br/>")}</p>`;
    })
    .join("");
}

/** 基于 Tiptap v3 的知识库富文本编辑器。 */
export function RichEditor({
  initialMarkdown,
  onSave,
}: {
  initialMarkdown: string;
  onSave: (text: string) => void;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: "输入正文内容…" }),
    ],
    content: markdownToInitialHtml(initialMarkdown),
  });

  useEffect(() => {
    if (editor && !editor.isDestroyed) {
      editor.commands.setContent(markdownToInitialHtml(initialMarkdown));
    }
  }, [initialMarkdown, editor]);

  if (!editor) return null;

  const tools = [
    { label: "H1", icon: Heading1, active: editor.isActive("heading", { level: 1 }), run: () => editor.chain().focus().toggleHeading({ level: 1 }).run() },
    { label: "H2", icon: Heading2, active: editor.isActive("heading", { level: 2 }), run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: "加粗", icon: Bold, active: editor.isActive("bold"), run: () => editor.chain().focus().toggleBold().run() },
    { label: "斜体", icon: Italic, active: editor.isActive("italic"), run: () => editor.chain().focus().toggleItalic().run() },
    { label: "无序列表", icon: List, active: editor.isActive("bulletList"), run: () => editor.chain().focus().toggleBulletList().run() },
    { label: "有序列表", icon: ListOrdered, active: editor.isActive("orderedList"), run: () => editor.chain().focus().toggleOrderedList().run() },
    { label: "引用", icon: Quote, active: editor.isActive("blockquote"), run: () => editor.chain().focus().toggleBlockquote().run() },
    { label: "代码块", icon: Code2, active: editor.isActive("codeBlock"), run: () => editor.chain().focus().toggleCodeBlock().run() },
    { label: "撤销", icon: Undo2, active: false, run: () => editor.chain().focus().undo().run() },
    { label: "重做", icon: Redo2, active: false, run: () => editor.chain().focus().redo().run() },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border bg-[var(--bg-subtle)]/60 p-1.5">
        <div className="flex flex-wrap items-center gap-0.5">
          {tools.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.label}
                type="button"
                title={t.label}
                onClick={t.run}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded transition-colors",
                  t.active ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]" : "text-[var(--ink-2)] hover:bg-[var(--bg-elevated)]",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => onSave(editor.getText({ blockSeparator: "\n\n" }))}
          className="rounded-[var(--radius-sm)] bg-[var(--accent)] px-3 py-1 text-[12px] font-semibold text-white hover:opacity-92"
        >
          保存预览
        </button>
      </div>
      <div className="ax-tiptap rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-5 py-4">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
