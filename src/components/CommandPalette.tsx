import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen,
  ExternalLink,
  Home,
  KeyRound,
  MessageSquareText,
  Network,
  Palette,
  Search,
  ShieldCheck,
  SunMoon,
  Users,
  Workflow,
} from "lucide-react";
import { THEME_PRESETS, useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint: string;
  icon: typeof Search;
  run: () => void;
}

export function CommandPalette() {
  const navigate = useNavigate();
  const { paletteOpen, setPaletteOpen, toggleLightDark, setStudioOpen, update, toast } = useTheme();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useMemo<CommandItem[]>(
    () => [
      { id: "go-chat", group: "工作台", label: "打开消息协作台", hint: "/app/chat · 12,480 会话", icon: MessageSquareText, run: () => navigate("/app/chat") },
      { id: "go-canvas", group: "工作台", label: "打开多智能体协作图", hint: "/app/canvas · 实时联动演示", icon: Workflow, run: () => navigate("/app/canvas") },
      { id: "go-org", group: "工作台", label: "打开组织架构与成员", hint: "/app/org · 10,500 成员", icon: Users, run: () => navigate("/app/org") },
      { id: "go-kb", group: "工作台", label: "打开知识库", hint: "/app/kb · 10,200 文档", icon: BookOpen, run: () => navigate("/app/kb") },
      { id: "go-admin", group: "工作台", label: "打开管理与安全中心", hint: "/app/admin · 42 项工具", icon: ShieldCheck, run: () => navigate("/app/admin") },
      { id: "go-preview", group: "外部与账号", label: "临时文章免登录预览", hint: "/preview/demo-token · 72h", icon: ExternalLink, run: () => navigate("/preview/demo-token") },
      { id: "go-login", group: "外部与账号", label: "登录与注册页", hint: "/login", icon: KeyRound, run: () => navigate("/login") },
      { id: "go-oauth", group: "外部与账号", label: "第三方授权确认页", hint: "/oauth/consent", icon: Network, run: () => navigate("/oauth/consent") },
      { id: "go-home", group: "外部与账号", label: "产品宣传首页", hint: "/", icon: Home, run: () => navigate("/") },
      { id: "act-dark", group: "外观", label: "切换亮色 / 暗色模式", hint: "即时切换", icon: SunMoon, run: () => toggleLightDark() },
      { id: "act-studio", group: "外观", label: "打开外观工坊（Custom CSS / JSON）", hint: "快捷键 T", icon: Palette, run: () => setStudioOpen(true) },
      ...THEME_PRESETS.map((p) => ({
        id: `preset-${p.id}`,
        group: "预设主题",
        label: `切换主题：${p.name}`,
        hint: p.desc,
        icon: Palette,
        run: () => {
          update({ preset: p.id, accentOverride: "" });
          toast(`已切换至「${p.name}」`);
        },
      })),
    ],
    [navigate, setStudioOpen, toast, toggleLightDark, update],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q) || i.group.toLowerCase().includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    setCursor(0);
  }, [query, paletteOpen]);

  useEffect(() => {
    if (paletteOpen) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => window.clearTimeout(t);
    }
    setQuery("");
  }, [paletteOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(!paletteOpen);
      } else if (!typing && !e.metaKey && !e.ctrlKey && e.key.toLowerCase() === "t") {
        e.preventDefault();
        setStudioOpen(true);
      } else if (e.key === "Escape" && paletteOpen) {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, setPaletteOpen, setStudioOpen]);

  const execute = (item: CommandItem) => {
    item.run();
    setPaletteOpen(false);
  };

  return (
    <AnimatePresence>
      {paletteOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setPaletteOpen(false)}
            className="fixed inset-0 z-50 bg-black/30"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="fixed left-1/2 top-[12vh] z-50 w-[560px] max-w-[calc(100vw-24px)] -translate-x-1/2 overflow-hidden rounded-[var(--radius-lg)] border bg-[var(--bg-surface)] shadow-[var(--shadow-float)]"
            data-trust-zone
            role="dialog"
            aria-label="快捷指令面板"
          >
            <div className="flex items-center gap-2.5 border-b px-4 py-3">
              <Search className="h-4 w-4 text-[var(--ink-muted)]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setCursor((c) => Math.min(filtered.length - 1, c + 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setCursor((c) => Math.max(0, c - 1));
                  } else if (e.key === "Enter" && filtered[cursor]) {
                    e.preventDefault();
                    execute(filtered[cursor]);
                  }
                }}
                placeholder="输入页面、动作或主题名…（例如：临时预览、暗色、协作图）"
                className="flex-1 bg-transparent text-[14px] text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)]"
              />
              <kbd className="rounded border bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10.5px] text-[var(--ink-muted)]">
                ESC
              </kbd>
            </div>
            <div className="max-h-[380px] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-[13px] text-[var(--ink-muted)]">未找到匹配项</div>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === cursor;
                  return (
                    <button
                      key={item.id}
                      onMouseEnter={() => setCursor(idx)}
                      onClick={() => execute(item)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-left transition-colors",
                        active ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]" : "text-[var(--ink)] hover:bg-[var(--bg-subtle)]",
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 shrink-0 opacity-80" />
                        <span className="truncate text-[13.5px] font-medium">{item.label}</span>
                      </div>
                      <span className="shrink-0 text-[11.5px] text-[var(--ink-muted)]">{item.hint}</span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
