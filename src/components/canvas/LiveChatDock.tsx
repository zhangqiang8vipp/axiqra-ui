import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  ChevronDown,
  MessageSquare,
  Send,
} from "lucide-react";
import { AgentIcon } from "@/components/AgentAvatar";
import {
  MODEL_RIBBONS,
  type LiveRoomMessage,
} from "@/components/canvas/agentBrandTheme";
import { cn } from "@/lib/utils";

/**
 * 底部无感实时聊天栏（默认极简一行文字，点击丝滑展开为最新协作对话流）。
 * - 零跳转、零模态遮挡，画布与实时对话无缝共生。
 * - 支持 Esc 收起、直接发消息、一键前往完整消息工作台。
 */
export function LiveChatDock({
  roomName,
  messages,
  onSend,
}: {
  roomName: string;
  messages: LiveRoomMessage[];
  onSend: (text: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const latest = messages[messages.length - 1];
  const latestRibbon = latest?.brand ? MODEL_RIBBONS[latest.brand] : null;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 60);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, messages.length]);

  const submit = () => {
    const t = draft.trim();
    if (!t) return;
    onSend(t);
    setDraft("");
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3.5 z-20 flex flex-col items-center px-3">
      <div className="pointer-events-auto w-full max-w-[560px]">
        <AnimatePresence initial={false} mode="wait">
          {open ? (
            <motion.div
              key="expanded"
              layout
              initial={{ opacity: 0, y: 14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.985 }}
              transition={{ type: "spring", stiffness: 360, damping: 32, mass: 0.85 }}
              className="ax-glass-float overflow-hidden rounded-[18px] border shadow-[var(--shadow-float)]"
            >
              {/* 顶部轻栏 */}
              <div className="flex items-center justify-between gap-2 border-b px-3.5 py-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 min-w-0 text-left group"
                >
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--signal)] ax-pulse-dot" />
                  <span className="truncate text-[12.5px] font-bold">{roomName}</span>
                  <span className="shrink-0 rounded-full bg-[var(--bg-subtle)] px-1.5 py-0.2 text-[10px] font-medium text-[var(--ink-muted)] tabular-nums">
                    {messages.length}
                  </span>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <Link
                    to="/app/chat"
                    className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-medium text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
                  >
                    完整对话
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
                    title="收起 (Esc)"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* 最新消息流 */}
              <div className="max-h-[260px] overflow-y-auto px-3.5 py-3 space-y-2.5">
                {messages.slice(-10).map((m) => {
                  const isSelf = Boolean(m.isSelf);
                  return (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.16 }}
                      className={cn("flex items-start gap-2", isSelf ? "flex-row" : "flex-row-reverse")}
                    >
                      <span
                        style={{ backgroundColor: m.senderHue }}
                        className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                      >
                        {m.senderInitial}
                      </span>
                      <div className={cn("max-w-[78%] space-y-0.5", isSelf ? "items-start" : "items-end flex flex-col")}>
                        <div className={cn("flex items-center gap-1.5 text-[10.5px] text-[var(--ink-muted)]", !isSelf && "flex-row-reverse")}>
                          <span className="font-semibold text-[var(--ink-2)]">{m.senderName}</span>
                          {m.agentHandle && <span className="font-mono">{m.agentHandle}</span>}
                          {m.brand && <AgentIcon brand={m.brand} size={11} />}
                          <span className="tabular-nums">{m.time}</span>
                        </div>
                        <div
                          className={cn(
                            "rounded-[12px] border px-2.5 py-1.5 text-[12px] leading-relaxed text-left",
                            isSelf
                              ? "border-[var(--accent)]/25 bg-[var(--accent-soft)] text-[var(--ink)]"
                              : "bg-[var(--bg-surface)] text-[var(--ink)]",
                          )}
                        >
                          {m.text}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
                <div ref={endRef} />
              </div>

              {/* 简约单行输入框 */}
              <div className="flex items-center gap-2 border-t bg-[var(--bg-surface)]/80 px-3 py-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      submit();
                    }
                  }}
                  placeholder={`发消息到 ${roomName}，可 @智能体…`}
                  className="flex-1 bg-transparent text-[12px] outline-none placeholder:text-[var(--ink-muted)]"
                />
                <button
                  type="button"
                  onClick={submit}
                  disabled={!draft.trim()}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--ink-on-accent)] transition-opacity hover:opacity-90 disabled:opacity-35"
                  title="发送"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.button
              key="collapsed"
              type="button"
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ type: "spring", stiffness: 400, damping: 34 }}
              onClick={() => setOpen(true)}
              style={
                latestRibbon
                  ? {
                      boxShadow: `0 12px 30px -14px ${latestRibbon.accent}45, var(--shadow-float)`,
                    }
                  : undefined
              }
              className="ax-glass-float group flex h-[40px] w-full items-center gap-2.5 overflow-hidden rounded-full border px-3.5 text-left shadow-[var(--shadow-float)] transition-colors hover:border-[var(--accent)]/40"
            >
              {/* 极淡左侧丝带呼吸点 */}
              <span
                style={{ backgroundColor: latestRibbon?.accent ?? "var(--signal)" }}
                className="h-1.5 w-1.5 shrink-0 rounded-full ax-pulse-dot"
              />
              {latest?.brand ? (
                <span className="shrink-0">
                  <AgentIcon brand={latest.brand} size={14} />
                </span>
              ) : (
                <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
              )}

              {/* 单行平滑切换的最新消息文本 */}
              <div className="relative flex-1 min-w-0 overflow-hidden h-[20px]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={latest?.id ?? "empty"}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="flex items-center gap-1.5 truncate text-[12px]"
                  >
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-[var(--ink-2)]">
                      {latest?.agentHandle ?? latest?.senderName ?? "协作室"}
                    </span>
                    <span className="truncate text-[var(--ink)]">{latest?.text ?? "暂无新消息"}</span>
                  </motion.div>
                </AnimatePresence>
              </div>

              <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                {latest?.time}
              </span>
              <span className="shrink-0 rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-2)] group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent-ink)] transition-colors">
                展开
              </span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
