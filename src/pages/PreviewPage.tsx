import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Markdown } from "@/components/Markdown";
import { DocTocRail } from "@/components/DocTocRail";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Clock,
  Copy,
  EyeOff,
  ListTree,
  Lock,
  ShieldCheck,
  SunMoon,
  X,
} from "lucide-react";
import { KB_DOCS } from "@/data/mockData";
import { AgentSilkRibbon, MODEL_RIBBONS } from "@/components/canvas/agentBrandTheme";
import { useTheme } from "@/lib/theme";
import { copyToClipboard } from "@/lib/utils";

/**
 * 免登录临时文章只读预览页（对应后端 GET /public/v1/preview/{token}）。
 * 内置可点击滚动高亮目录大纲（DocTocRail），桌面端右侧悬浮常驻，小屏折叠浮层。
 */
export function PreviewPage() {
  const { token } = useParams();
  const { toggleLightDark, toast, config } = useTheme();
  const [revoked, setRevoked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mobileToc, setMobileToc] = useState(false);
  const doc = KB_DOCS["doc-v24"];

  const handleCopy = async () => {
    const ok = await copyToClipboard(window.location.href);
    setCopied(ok);
    toast(ok ? "已复制临时阅读链接" : "复制失败，请手动复制地址栏");
    window.setTimeout(() => setCopied(false), 1800);
  };

  if (revoked) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-6">
        <div className="ax-aura" />
        <div
          className="relative z-10 w-full max-w-md overflow-hidden rounded-[22px] border bg-[var(--bg-surface)] p-8 text-center shadow-[var(--shadow-float)]"
          data-trust-zone
        >
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--danger-soft)] text-[var(--danger)]">
            <EyeOff className="h-6 w-6" />
          </div>
          <h1 className="text-[19px] font-bold">该临时链接已停用</h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--ink-muted)]">
            分享者已手动收回这篇文档的只读访问权限，或链接已超过有效时长。请联系分享者重新生成。
          </p>
          <div className="mt-6 flex items-center justify-center gap-2.5">
            <button
              onClick={() => setRevoked(false)}
              className="rounded-full border bg-[var(--bg-elevated)] px-4 py-2 text-[13px] font-medium hover:bg-[var(--bg-subtle)]"
            >
              恢复演示状态
            </button>
            <Link
              to="/app/kb"
              className="rounded-full bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-[var(--ink-on-accent)] hover:opacity-92"
            >
              返回知识库
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative min-h-screen ${config.preset === "aurora-quantum" ? "bg-transparent" : "bg-[var(--bg-canvas)]"}`}>
      <div className="ax-aura" />

      <header className="sticky top-0 z-20 border-b ax-glass-float">
        <div className="mx-auto flex max-w-[1220px] items-center justify-between gap-3 px-5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/app/kb"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-[var(--bg-elevated)] text-[var(--ink-2)] hover:text-[var(--ink)]"
              title="返回知识库"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold">
                <span className="truncate">{doc.title}</span>
                <span className="shrink-0 rounded-full bg-[var(--signal-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--signal-ink)]">
                  只读预览
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                <Clock className="h-3 w-3" />
                <span>将于 71 小时 42 分钟后自动失效 · 无需登录</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={() => setMobileToc(true)}
              className="flex lg:hidden items-center gap-1 rounded-full border bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] font-medium"
            >
              <ListTree className="h-3.5 w-3.5" />
              目录
            </button>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1 rounded-full border bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] font-medium hover:bg-[var(--bg-subtle)]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[var(--signal)]" /> : <Copy className="h-3.5 w-3.5" />}
              复制链接
            </button>
            <button
              onClick={() => setRevoked(true)}
              className="rounded-full border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3 py-1.5 text-[12px] font-medium text-[var(--danger)] hover:opacity-90"
            >
              演示停用
            </button>
            <button
              onClick={(e) => toggleLightDark({ x: e.clientX, y: e.clientY })}
              className="flex h-8 w-8 items-center justify-center rounded-full border bg-[var(--bg-elevated)] text-[var(--ink-2)] hover:text-[var(--ink)]"
              title="切换亮暗"
            >
              <SunMoon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* 主体：左正文阅读纸张 + 右悬浮无边框目录大纲 */}
      <main className="relative z-10 mx-auto max-w-[1220px] px-5 py-7">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_248px]">
          <div className="min-w-0 space-y-4">
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-full border bg-[var(--bg-surface)]/90 px-4 py-2 text-[12px] text-[var(--ink-2)] backdrop-blur-sm"
              data-trust-zone
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--signal)]" />
                <span>已自动隐藏内部讨论、历史草稿与未公开附件</span>
              </div>
              <span className="flex items-center gap-1 font-mono text-[11px] text-[var(--ink-muted)]">
                <Lock className="h-3 w-3" />
                {token ?? "demo-token"}
              </span>
            </div>

            <article className="overflow-hidden rounded-[22px] border bg-[var(--bg-surface)] shadow-[var(--shadow-float)]">
              <div className="relative border-b px-7 py-5 sm:px-11">
                <AgentSilkRibbon idSuffix="preview-hdr" ribbon={MODEL_RIBBONS.gemini} subtle />
                <div className="relative z-[1] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-[12px] text-[var(--ink-2)]">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                      <BookOpen className="h-3.5 w-3.5" />
                    </span>
                    <span className="font-medium">{doc.space}</span>
                    <span>·</span>
                    <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] font-semibold">
                      {doc.version}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11.5px] text-[var(--ink-muted)]">
                    <span>整理：{doc.owner}</span>
                    <span>·</span>
                    <span>{doc.updatedAt}更新</span>
                  </div>
                </div>
              </div>

              <div className="px-7 py-8 sm:px-11 sm:py-10">
                <Markdown serif>{doc.markdown}</Markdown>
              </div>
            </article>

            <footer className="pt-2 text-center text-[12px] text-[var(--ink-muted)]">
              由 <strong>AXIQRA</strong> 安全生成 · 默认 72 小时自动失效，最长可设 30 天
            </footer>
          </div>

          {/* 桌面端：极简无框悬浮目录栏（可点击平滑跳转 + 实时阅读进度） */}
          <aside className="sticky top-[74px] hidden lg:block space-y-6 py-2">
            <DocTocRail markdown={doc.markdown} layoutId="preview-toc-active" />

            <div className="space-y-2.5 border-t border-[var(--line)]/70 pt-5 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-[var(--ink-muted)]">所属空间</span>
                <span className="font-medium text-[var(--ink)]">{doc.space}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--ink-muted)]">当前版本</span>
                <span className="font-mono font-semibold text-[var(--ink)]">{doc.version}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--ink-muted)]">整理人</span>
                <span className="font-medium text-[var(--ink)]">{doc.owner}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--ink-muted)]">剩余时长</span>
                <span className="font-mono text-[var(--signal-ink)] tabular-nums">71h 42m</span>
              </div>
            </div>

            <button
              onClick={handleCopy}
              className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[var(--accent-soft)] py-2 text-[12px] font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "已复制链接" : "复制阅读链接"}
            </button>
          </aside>
        </div>
      </main>

      {/* 小屏目录浮层 */}
      <AnimatePresence>
        {mobileToc && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileToc(false)}
              className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] lg:hidden"
            />
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              className="fixed inset-x-4 bottom-4 z-50 rounded-[20px] border bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-float)] lg:hidden"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[13.5px] font-bold">页面目录</span>
                <button onClick={() => setMobileToc(false)} className="rounded-full p-1 text-[var(--ink-muted)]">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <DocTocRail
                markdown={doc.markdown}
                layoutId="preview-mobile-toc"
                onAfterJump={() => setMobileToc(false)}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
