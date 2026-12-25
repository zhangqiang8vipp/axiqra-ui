import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Cpu,
  FileDiff,
  GitBranch,
  Globe2,
  Lock,
  MessageSquare,
  ShieldCheck,
  SunMoon,
  Users,
} from "lucide-react";
import { AgentIcon } from "@/components/AgentAvatar";
import { CommandPalette } from "@/components/CommandPalette";
import { ThemeStudio } from "@/components/ThemeStudio";
import { AgentSilkRibbon, MODEL_RIBBONS } from "@/components/canvas/agentBrandTheme";
import {
  ChatScene,
  KbScene,
  OrgSecurityScene,
  SwarmScene,
  ThemeFxScene,
} from "@/components/landing/LandingShowcaseScenes";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const GITHUB_REPO_URL = "https://github.com/zhangqiang8vipp/axiqra";

function GithubMark({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.13-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a10.95 10.95 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

const HERO_BRANCHES = [
  { id: "claude", label: "Claude Opus", meta: "林知遥 · 文案与 Diff", status: "已提交 +5 -3", file: "preview/banner.tsx", note: "+5 -3 · exit 0", kb: "《发版手册 v24》", brand: "claude" as const, color: MODEL_RIBBONS.claude.accent },
  { id: "openai", label: "GPT-5 Codex", meta: "林知遥 · 索引与回归", status: "压测 99.4%", file: "migrations/024_idx.sql", note: "P99 18ms · 零回滚", kb: "《数据库变更记录》", brand: "openai" as const, color: MODEL_RIBBONS.openai.accent },
  { id: "gemini", label: "Gemini 2.5 Pro", meta: "陈明轩 · 规范检索", status: "命中 3 篇", file: "docs/临时分享规范.md", note: "检出旧上限「7 天」", kb: "《双内核边界契约》", brand: "gemini" as const, color: MODEL_RIBBONS.gemini.accent },
  { id: "deepseek", label: "DeepSeek R1", meta: "苏清禾 · 边界复核", status: "零冲突通过", file: "tests/preview_acl_test.go", note: "18 组越权用例通过", kb: "《外链隔离白皮书》", brand: "deepseek" as const, color: MODEL_RIBBONS.deepseek.accent },
] as const;

const PAGE_SECTIONS = [
  { id: "sec-hero", label: "开场" },
  { id: "sec-chat", label: "消息协作" },
  { id: "sec-swarm", label: "蜂群编排" },
  { id: "sec-kb", label: "知识与外链" },
  { id: "sec-org", label: "组织与安全" },
  { id: "sec-theme", label: "主题与画质" },
] as const;

/** 上下滚动连续虚实过渡：进入由虚入实，离开由实转虚（纯 GPU transform/opacity，核显同样流畅） */
function ScrollFadeSection({
  id,
  className,
  children,
  staySolidAtEnd = false,
}: {
  id: string;
  className?: string;
  children: ReactNode;
  staySolidAtEnd?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: staySolidAtEnd ? ["start end", "end end"] : ["start end", "end start"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 210, damping: 32, restDelta: 0.001 });

  const opacity = useTransform(
    smooth,
    staySolidAtEnd ? [0, 0.28, 1] : [0, 0.22, 0.78, 1],
    staySolidAtEnd ? [0.16, 1, 1] : [0.16, 1, 1, 0.18],
  );
  const y = useTransform(
    smooth,
    staySolidAtEnd ? [0, 0.28, 1] : [0, 0.22, 0.78, 1],
    staySolidAtEnd ? [32, 0, 0] : [32, 0, 0, -24],
  );
  const scale = useTransform(
    smooth,
    staySolidAtEnd ? [0, 0.28, 1] : [0, 0.22, 0.78, 1],
    staySolidAtEnd ? [0.978, 1, 1] : [0.978, 1, 1, 0.985],
  );

  return (
    <section id={id} ref={ref} className={className}>
      <motion.div
        style={reduced ? undefined : { opacity, y, scale, transformOrigin: "50% 40%" }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </section>
  );
}

export function LandingPage() {
  const { config, gpuInfo, effectiveFxTier, update, toggleLightDark, setStudioOpen } = useTheme();
  const isQuantum = config.preset === "aurora-quantum";
  const reduced = useReducedMotion();
  const [heroIdx, setHeroIdx] = useState(0);
  const [activeSec, setActiveSec] = useState("sec-hero");
  const activeHero = HERO_BRANCHES[heroIdx];

  // 首屏离开视口时平滑虚化微缩，确保第一下滚轮就有虚实层次
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroSmooth = useSpring(heroProgress, { stiffness: 220, damping: 32, restDelta: 0.001 });
  const heroOpacity = useTransform(heroSmooth, [0, 0.45, 1], [1, 0.88, 0.14]);
  const heroScale = useTransform(heroSmooth, [0, 1], [1, 0.968]);
  const heroY = useTransform(heroSmooth, [0, 1], [0, -28]);

  // 顶部细线进度
  const { scrollYProgress } = useScroll();
  const topScaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });

  // 移除导致滚轮发涩发拽的 scroll-snap-type，保留纯原生自由丝滑滚动

  // 右缘极简纵向章节圆点追踪
  useEffect(() => {
    const onScroll = () => {
      const mid = window.innerHeight * 0.42;
      let hit = "sec-hero";
      for (const s of PAGE_SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= mid) hit = s.id;
      }
      setActiveSec(hit);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const jumpTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div
      className={cn(
        "relative min-h-screen text-[var(--ink)]",
        isQuantum ? "bg-transparent" : "bg-[var(--bg-canvas)]",
      )}
    >
      <div className="ax-aura" />

      {/* 视口上下边缘轻柔羽化渐变（仅非极光主题启用，让极光背景保持通透） */}
      {!isQuantum && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-12 z-20 h-9"
            style={{ background: "linear-gradient(to bottom, var(--bg-canvas), transparent)" }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 bottom-0 z-20 h-12"
            style={{ background: "linear-gradient(to top, var(--bg-canvas), transparent)" }}
          />
        </>
      )}

      {/* 极简纯净顶栏（已彻底去掉多余中间三项导航） */}
      <header className="sticky top-0 z-30 border-b ax-glass-float">
        <motion.div
          style={{ scaleX: topScaleX }}
          className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[2px] origin-left bg-gradient-to-r from-[#d96b43] via-[#4f6ef7] to-[#0d9488]"
        />
        <div className="mx-auto flex h-12 w-full max-w-[1340px] items-center justify-between gap-4 px-5 sm:px-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex items-center gap-2"
          >
            <div className="flex h-6.5 w-6.5 items-center justify-center rounded-[8px] bg-[var(--accent)] text-[11.5px] font-extrabold text-[var(--ink-on-accent)]">
              A
            </div>
            <span className="text-[14px] font-extrabold tracking-tight">AXIQRA</span>
          </button>

          <div className="flex items-center gap-2">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border bg-[var(--bg-elevated)] px-3 text-[12px] font-medium text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]"
              title="GitHub 开源仓库"
            >
              <GithubMark className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">GitHub</span>
            </a>
            <button
              type="button"
              onClick={(e) => toggleLightDark({ x: e.clientX, y: e.clientY })}
              className="flex h-8 w-8 items-center justify-center rounded-full border bg-[var(--bg-elevated)] text-[var(--ink-2)] hover:text-[var(--ink)]"
              title="切换亮暗"
            >
              <SunMoon className="h-4 w-4" />
            </button>
            <Link
              to="/login"
              className="rounded-full px-3.5 py-1 text-[12px] font-medium text-[var(--ink-2)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
            >
              登录
            </Link>
            <Link
              to="/app/chat"
              className="ax-q-glow flex items-center gap-1 rounded-full bg-[var(--accent)] px-4 py-1 text-[12px] font-semibold text-[var(--ink-on-accent)] shadow-sm transition-transform hover:-translate-y-0.5"
            >
              工作台展示
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* 右缘极简纵向翻页圆点（无边框、零打扰） */}
      <nav className="fixed right-3 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-2.5 lg:flex" aria-label="章节导航">
        {PAGE_SECTIONS.map((s) => {
          const active = activeSec === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => jumpTo(s.id)}
              title={s.label}
              className="group relative flex h-4 w-4 items-center justify-center"
            >
              <span
                className={cn(
                  "rounded-full transition-all duration-250",
                  active
                    ? "h-5 w-1.5 bg-[var(--accent)]"
                    : "h-1.5 w-1.5 bg-[var(--ink-muted)]/45 group-hover:bg-[var(--ink)]",
                )}
              />
            </button>
          );
        })}
      </nav>

      {/* 第 1 页：开场 Hero —— 与全站统一 1340px 栅格，向下滚动时平滑退虚微缩 */}
      <section
        id="sec-hero"
        ref={heroRef}
        className="relative z-10 flex min-h-[calc(100vh-48px)] w-full flex-col justify-center py-8 scroll-mt-12"
      >
        <motion.div
          style={reduced ? undefined : { opacity: heroOpacity, scale: heroScale, y: heroY, transformOrigin: "50% 38%" }}
          className="mx-auto grid w-full max-w-[1340px] items-center gap-8 px-5 will-change-transform sm:px-8 lg:grid-cols-[0.86fr_1.14fr] lg:gap-10"
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5"
          >
            <div className="inline-flex items-center gap-2 rounded-full border bg-[var(--bg-surface)]/85 px-3 py-1 text-[11.5px] font-semibold text-[var(--ink-2)] backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--signal)] ax-pulse-dot" />
              <span>开源 · 知识库 × 多智能体协作</span>
            </div>

            <h1 className="text-[42px] font-extrabold leading-[1.08] tracking-[-0.04em] sm:text-[58px]">
              让讨论与智能体
              <br />
              <span className="ax-text-shimmer bg-gradient-to-r from-[#d96b43] via-[#4f6ef7] to-[#0d9488] bg-clip-text text-transparent">
                自然沉淀成知识
              </span>
            </h1>

            <p className="max-w-lg text-[15px] leading-relaxed text-[var(--ink-2)]">
              一人可挂多台智能体，各自按规则分工。聊完直接留成文档；要给外部看，发一条 72 小时只读链接就够。
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/app/chat"
                className="ax-q-glow inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-2.5 text-[13.5px] font-semibold text-[var(--ink-on-accent)] shadow-[var(--shadow-float)] transition-transform hover:-translate-y-0.5"
              >
                工作台展示
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border bg-[var(--bg-elevated)] px-4 py-2.5 text-[13px] font-semibold text-[var(--ink)] hover:bg-[var(--bg-subtle)]"
              >
                <GithubMark className="h-4 w-4" />
                GitHub 开源
              </a>
              <button
                type="button"
                onClick={() => jumpTo("sec-chat")}
                className="inline-flex items-center gap-1 px-2 py-2 text-[12.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                <ArrowDown className="h-3.5 w-3.5" />
                往下看
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              {[
                { icon: MessageSquare, val: "12,480", label: "会话", sub: "思考、命令与代码差异", c: "#d96b43" },
                { icon: GitBranch, val: "21,000", label: "节点", sub: "并发调度与心跳监测", c: "#0d9488" },
                { icon: BookOpen, val: "10,200", label: "文档", sub: "自动沉淀与版本追溯", c: "#4f6ef7" },
                { icon: Users, val: "10,500", label: "成员", sub: "人、节点、模型各归其位", c: "#7c3aed" },
              ].map((m) => (
                <div key={m.label} className="rounded-[15px] border bg-[var(--bg-surface)]/85 p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <m.icon className="h-4 w-4" style={{ color: m.c }} />
                    <span className="font-mono text-[16px] font-extrabold tabular-nums" style={{ color: m.c }}>{m.val}</span>
                  </div>
                  <div className="text-[12px] font-bold">{m.label}</div>
                  <div className="truncate text-[10.5px] text-[var(--ink-muted)]">{m.sub}</div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* 右侧：丝带连线无缝贴合卡片边缘（点击任一模型切换光束与下方实景条） */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-4"
          >
            <div className="flex min-h-[328px] items-stretch rounded-[24px] border bg-[var(--bg-surface)]/82 px-5 py-6 ax-dot-grid sm:px-7">
              {/* 左中枢 */}
              <div className="flex items-center shrink-0">
                <div className="relative flex h-[132px] w-[134px] flex-col items-center justify-center gap-2 overflow-hidden rounded-[20px] border bg-[var(--bg-elevated)] shadow-xs">
                  <AgentSilkRibbon idSuffix="hero-clean-hub" ribbon={MODEL_RIBBONS[activeHero.brand]} subtle />
                  <div className="relative z-[1]">
                    <div className="flex h-[46px] w-[46px] items-center justify-center rounded-full bg-[#2563eb] text-[16.5px] font-bold text-white">林</div>
                    <span className="absolute -bottom-1 -right-1 flex h-[20px] w-[20px] items-center justify-center rounded-full border-2 border-[var(--bg-elevated)] bg-[var(--bg-surface)]">
                      <AgentIcon brand={activeHero.brand} size={11} />
                    </span>
                  </div>
                  <div className="relative z-[1] text-center leading-tight">
                    <div className="text-[12px] font-bold">总控协作中心</div>
                    <div className="text-[9.5px] text-[var(--ink-muted)]">点右侧切换光束</div>
                  </div>
                </div>
              </div>

              {/* 自适应中间连线区（像素级吻合左右两端，永不断裂） */}
              <div className="relative hidden flex-1 min-w-[70px] sm:block">
                <svg viewBox="0 0 180 280" preserveAspectRatio="none" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
                  <defs>
                    {HERO_BRANCHES.map((b, i) => {
                      const ty = 35 + i * 70;
                      return (
                        <linearGradient key={b.id} id={`lp-hq-${b.id}`} gradientUnits="userSpaceOnUse" x1="0" y1="140" x2="180" y2={ty}>
                          <stop offset="0%" stopColor="var(--line-strong)" stopOpacity="0.65" />
                          <stop offset="100%" stopColor={b.color} stopOpacity="1" />
                        </linearGradient>
                      );
                    })}
                  </defs>
                  {HERO_BRANCHES.map((b, i) => {
                    const ty = 35 + i * 70;
                    const active = i === heroIdx;
                    const d = `M 0 140 C 86 140, 94 ${ty}, 180 ${ty}`;
                    return (
                      <g key={b.id}>
                        <path d={d} fill="none" stroke={`url(#lp-hq-${b.id})`} strokeWidth={active ? 2.8 : 1.5} opacity={active ? 1 : 0.48} />
                        {active && <path d={d} fill="none" stroke={b.color} strokeWidth="2.8" strokeLinecap="round" className="ax-beam" />}
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* 右 4 张可点击模型丝带卡 */}
              <div className="flex flex-1 sm:flex-initial flex-col justify-between gap-2.5 pl-4 sm:pl-0">
                {HERO_BRANCHES.map((b, i) => {
                  const active = i === heroIdx;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setHeroIdx(i)}
                      className={cn(
                        "relative flex w-full sm:w-[270px] items-center justify-between gap-2 overflow-hidden rounded-[14px] border bg-[var(--bg-elevated)] px-3.5 py-2.5 text-left transition-all",
                        active ? "shadow-sm" : "opacity-80 hover:opacity-100",
                      )}
                      style={{ borderColor: active ? b.color : undefined }}
                    >
                      <AgentSilkRibbon idSuffix={`lp-hb-${b.id}`} ribbon={MODEL_RIBBONS[b.brand]} subtle />
                      <div className="relative z-[1] flex items-center gap-2.5 min-w-0">
                        <AgentIcon brand={b.brand} size={20} />
                        <div className="min-w-0">
                          <div className="truncate text-[12.5px] font-bold">{b.label}</div>
                          <div className="truncate text-[10.5px] text-[var(--ink-muted)]">{b.meta}</div>
                        </div>
                      </div>
                      <span
                        className="relative z-[1] shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-semibold"
                        style={{ backgroundColor: MODEL_RIBBONS[b.brand].wash, color: b.color }}
                      >
                        {b.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 随左侧点击实时联动的 3 条产出摘要 */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-[11.5px]">
              <div className="flex items-center gap-2.5 rounded-[13px] border bg-[var(--bg-surface)]/90 px-3.5 py-2.5">
                <FileDiff className="h-4 w-4 shrink-0" style={{ color: activeHero.color }} />
                <div className="min-w-0">
                  <div className="truncate font-mono text-[11px] font-bold">{activeHero.file}</div>
                  <div className="truncate font-mono text-[10px] text-[var(--ink-muted)]">{activeHero.note}</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-[13px] border bg-[var(--bg-surface)]/90 px-3.5 py-2.5">
                <Globe2 className="h-4 w-4 shrink-0 text-[var(--signal)]" />
                <div className="min-w-0">
                  <div className="truncate text-[11px] font-bold">{activeHero.kb}</div>
                  <div className="text-[10px] text-[var(--ink-muted)]">已自动沉淀 · 72h 外链</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-[13px] border bg-[var(--bg-surface)]/90 px-3.5 py-2.5">
                <Cpu className="h-4 w-4 shrink-0 text-[#4f6ef7]" />
                <div className="min-w-0">
                  <div className="truncate text-[11px] font-bold">
                    {effectiveFxTier === "ultra" ? "极致档 WebGL2" : effectiveFxTier === "balanced" ? "均衡档 星云星座" : "省电档 纯静"}
                  </div>
                  <div className="truncate text-[10px] text-[var(--ink-muted)]">{gpuInfo.renderer}</div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* 第 2 页：消息协作 */}
      <ScrollFadeSection
        id="sec-chat"
        className="relative z-10 mx-auto w-full max-w-[1340px] scroll-mt-12 border-t px-5 py-14 sm:px-8"
      >
        <div className="mb-5 space-y-1.5">
          <div className="flex items-center gap-2 text-[11.5px] font-bold text-[#d96b43]">
            <span className="font-mono">01</span>
            <span>消息协作</span>
          </div>
          <h2 className="text-[24px] font-extrabold tracking-[-0.025em] sm:text-[28px]">
            一条回复，看清思考、命令与改动
          </h2>
        </div>
        <ChatScene />
      </ScrollFadeSection>

      {/* 第 3 页：蜂群编排 */}
      <ScrollFadeSection
        id="sec-swarm"
        className="relative z-10 mx-auto w-full max-w-[1340px] scroll-mt-12 border-t px-5 py-14 sm:px-8"
      >
        <div className="mb-5 space-y-1.5">
          <div className="flex items-center gap-2 text-[11.5px] font-bold text-[#0d9488]">
            <span className="font-mono">02</span>
            <span>蜂群编排</span>
          </div>
          <h2 className="text-[24px] font-extrabold tracking-[-0.025em] sm:text-[28px]">
            多智能体分工并发，打回时沿外缘自动重审
          </h2>
        </div>
        <SwarmScene />
      </ScrollFadeSection>

      {/* 第 4 页：知识与外链 */}
      <ScrollFadeSection
        id="sec-kb"
        className="relative z-10 mx-auto w-full max-w-[1340px] scroll-mt-12 border-t px-5 py-14 sm:px-8"
      >
        <div className="mb-5 space-y-1.5">
          <div className="flex items-center gap-2 text-[11.5px] font-bold text-[#4f6ef7]">
            <span className="font-mono">03</span>
            <span>知识与外链</span>
          </div>
          <h2 className="text-[24px] font-extrabold tracking-[-0.025em] sm:text-[28px]">
            结论直接留成文档，对外发条 72 小时只读链接
          </h2>
        </div>
        <KbScene />
      </ScrollFadeSection>

      {/* 第 5 页：组织与安全 */}
      <ScrollFadeSection
        id="sec-org"
        className="relative z-10 mx-auto w-full max-w-[1340px] scroll-mt-12 border-t px-5 py-14 sm:px-8"
      >
        <div className="mb-5 space-y-1.5">
          <div className="flex items-center gap-2 text-[11.5px] font-bold text-[#7c3aed]">
            <span className="font-mono">04</span>
            <span>组织与安全</span>
          </div>
          <h2 className="text-[24px] font-extrabold tracking-[-0.025em] sm:text-[28px]">
            万级规模照常流畅，密钥默认上锁、操作留痕
          </h2>
        </div>
        <OrgSecurityScene />
      </ScrollFadeSection>

      {/* 第 6 页：主题与画质 + 双内核收尾 + CTA（到底保持清晰不虚出） */}
      <ScrollFadeSection
        id="sec-theme"
        staySolidAtEnd
        className="relative z-10 mx-auto w-full max-w-[1340px] scroll-mt-12 border-t px-5 py-14 sm:px-8"
      >
        <div className="mb-5 space-y-1.5">
          <div className="flex items-center gap-2 text-[11.5px] font-bold text-[#38bdf8]">
            <span className="font-mono">05</span>
            <span>主题与画质</span>
          </div>
          <h2 className="text-[24px] font-extrabold tracking-[-0.025em] sm:text-[28px]">
            七套外观随点切换，特效按显卡自动收放
          </h2>
        </div>

        <ThemeFxScene
          preset={config.preset}
          fxTier={config.fxTier}
          effectiveFxTier={effectiveFxTier}
          gpuInfo={gpuInfo}
          onSelectPreset={(id, pos) => update({ preset: id, accentOverride: "" }, pos)}
          onSelectFxTier={(t, pos) => update({ fxTier: t }, pos)}
        />

        {/* 双内核闭环总结 + 收尾 CTA */}
        <div className="mt-8 space-y-5">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-[18px] border bg-[var(--bg-surface)]/85 p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-[14.5px] font-extrabold">
                <GitBranch className="h-4.5 w-4.5 text-[#d96b43]" />
                多智能体编排 · 桌面端
              </div>
              <span className="text-[11.5px] text-[var(--ink-muted)]">CLI / ACP 接入 · 隔离工作树 · 并发协作与 Diff 确认</span>
            </div>
            <div className="rounded-[18px] border bg-[var(--bg-surface)]/85 p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-[14.5px] font-extrabold">
                <BookOpen className="h-4.5 w-4.5 text-[#0d9488]" />
                知识库与权限 · Web 端
              </div>
              <span className="text-[11.5px] text-[var(--ink-muted)]">Obsidian / Notion 迁移 · 版本与目录 · 72h 外链与国密保护</span>
            </div>
          </div>

          <div className="ax-q-border relative overflow-hidden rounded-[22px] border bg-[var(--bg-surface)] px-6 py-10 text-center shadow-[var(--shadow-float)]">
            <AgentSilkRibbon idSuffix="footer-clean" ribbon={MODEL_RIBBONS.gemini} />
            <div className="relative z-[1] mx-auto max-w-xl space-y-3.5">
              <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--signal-ink)]">
                <ShieldCheck className="h-4 w-4 text-[var(--signal)]" />
                <span><Lock className="inline h-3 w-3 mr-1" />内部讨论留给自己，只读链接发给外界</span>
              </div>
              <h2 className="text-[28px] font-extrabold tracking-tight sm:text-[32px]">
                去工作台里转一圈
              </h2>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <Link
                  to="/app/chat"
                  className="ax-q-glow inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-6 py-2.5 text-[13.5px] font-semibold text-[var(--ink-on-accent)] transition-transform hover:-translate-y-0.5"
                >
                  工作台展示
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border bg-[var(--bg-elevated)] px-5 py-2.5 text-[13px] font-medium hover:bg-[var(--bg-subtle)]"
                >
                  <GithubMark className="h-4 w-4" />
                  GitHub 源码
                </a>
                <Link
                  to="/login"
                  className="rounded-full border bg-[var(--bg-elevated)] px-5 py-2.5 text-[13px] font-medium hover:bg-[var(--bg-subtle)]"
                >
                  登录
                </Link>
                <button
                  type="button"
                  onClick={() => setStudioOpen(true)}
                  className="rounded-full border bg-[var(--bg-elevated)] px-5 py-2.5 text-[13px] font-medium hover:bg-[var(--bg-subtle)]"
                >
                  外观设置
                </button>
              </div>
            </div>
          </div>
        </div>

        <footer className="mt-10 border-t py-5">
          <div className="flex w-full flex-wrap items-center justify-between gap-4 text-[12px] text-[var(--ink-muted)]">
            <span><strong className="text-[var(--ink)]">AXIQRA</strong> · 知识库与多智能体协作</span>
            <div className="flex items-center gap-5">
              <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-[var(--ink)]">
                <GithubMark className="h-3.5 w-3.5" />
                GitHub
              </a>
              <Link to="/login" className="hover:text-[var(--ink)]">登录</Link>
              <Link to="/app/chat" className="font-semibold text-[var(--accent-ink)] hover:underline">工作台展示 →</Link>
            </div>
          </div>
        </footer>
      </ScrollFadeSection>

      <ThemeStudio />
      <CommandPalette />
    </div>
  );
}
