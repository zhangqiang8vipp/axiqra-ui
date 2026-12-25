import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen,
  Building2,
  ChevronDown,
  ExternalLink,
  Home,
  Lock,
  MessageSquareText,
  Palette,
  Search,
  ShieldCheck,
  SunMoon,
  Users,
  Workflow,
} from "lucide-react";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { CommandPalette } from "./CommandPalette";
import { ThemeStudio } from "./ThemeStudio";

const PREFETCH_MAP: Record<string, () => Promise<unknown>> = {
  "/app/chat": () => import("@/pages/ChatPage"),
  "/app/canvas": () => import("@/pages/CanvasPage"),
  "/app/org": () => import("@/pages/OrgPage"),
  "/app/kb": () => import("@/pages/KbPage"),
  "/app/admin": () => import("@/pages/AdminPage"),
};

const NAV_ITEMS = [
  { to: "/app/chat", label: "消息", icon: MessageSquareText },
  { to: "/app/canvas", label: "协作图", icon: Workflow },
  { to: "/app/org", label: "组织", icon: Users },
  { to: "/app/kb", label: "知识库", icon: BookOpen },
  { to: "/app/admin", label: "管理", icon: ShieldCheck },
];

const TENANTS = [
  { id: "t-star", name: "星启科技团队", role: "所有者", members: "10,500" },
  { id: "t-demo", name: "外部交付沙盒", role: "管理员", members: "24" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { setStudioOpen, setPaletteOpen, toggleLightDark, isDark, toast, config } = useTheme();
  const [tenantIdx, setTenantIdx] = useState(0);
  const [tenantMenu, setTenantMenu] = useState(false);
  const location = useLocation();
  const tenant = TENANTS[tenantIdx];

  // 空闲时后台预加载全部工作台路由分包，切换页签零卡顿秒开
  useEffect(() => {
    const loaders = Object.values(PREFETCH_MAP);
    const run = () => {
      loaders.forEach((fn, i) => {
        window.setTimeout(() => {
          void fn();
        }, i * 160);
      });
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(run, { timeout: 1200 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(run, 400);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      className={cn(
        "relative flex h-screen w-screen flex-col overflow-hidden text-[var(--ink)]",
        config.preset === "aurora-quantum" ? "bg-transparent" : "bg-[var(--bg-canvas)]",
      )}
    >
      <div className="ax-aura" />

      {/* 顶部浮栏（轻量光学玻璃，不堆重 blur） */}
      <header className="relative z-20 flex h-[54px] shrink-0 items-center justify-between gap-3 border-b px-3.5 ax-glass-float">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link to="/" className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-[var(--bg-subtle)]">
            <div className="flex h-7 w-7 items-center justify-center rounded-[9px] bg-[var(--accent)] text-[13px] font-extrabold text-[var(--ink-on-accent)] shadow-xs">
              A
            </div>
            <span className="text-[14px] font-bold tracking-tight hidden sm:inline">AXIQRA</span>
          </Link>

          <span className="h-4 w-px bg-[var(--line-strong)] hidden sm:block" />

          {/* 团队 / 租户切换器 */}
          <div className="relative">
            <button
              onClick={() => setTenantMenu((v) => !v)}
              className="flex items-center gap-2 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[12.5px] font-medium hover:border-[var(--line-strong)]"
            >
              <Building2 className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="max-w-[130px] truncate">{tenant.name}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            </button>
            <AnimatePresence>
              {tenantMenu && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setTenantMenu(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-0 top-full z-40 mt-1.5 w-60 rounded-[var(--radius-md)] border bg-[var(--bg-surface)] p-1.5 shadow-[var(--shadow-float)]"
                    data-trust-zone
                  >
                    <div className="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      切换工作空间
                    </div>
                    {TENANTS.map((t, idx) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setTenantIdx(idx);
                          setTenantMenu(false);
                          toast(`已切换至「${t.name}」`);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-[12.5px] transition-colors",
                          idx === tenantIdx ? "bg-[var(--accent-soft)] text-[var(--accent-ink)] font-medium" : "hover:bg-[var(--bg-subtle)]",
                        )}
                      >
                        <div>
                          <div>{t.name}</div>
                          <div className="text-[11px] text-[var(--ink-muted)]">
                            {t.role} · {t.members} 人
                          </div>
                        </div>
                        {idx === tenantIdx && <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />}
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* 中部全局搜索 / ⌘K 指令 */}
        <button
          onClick={() => setPaletteOpen(true)}
          className="hidden md:flex w-[320px] max-w-[36vw] items-center justify-between gap-2 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-3 py-1.5 text-[12.5px] text-[var(--ink-muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--ink-2)]"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="h-3.5 w-3.5 shrink-0" />
            搜索会话、成员、文档或快捷指令…
          </span>
          <kbd className="rounded border bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-medium">⌘K</kbd>
        </button>

        {/* 右侧状态与外观控制 */}
        <div className="flex items-center gap-1.5">
          {config.devMode && (
            <span className="hidden lg:inline-flex items-center rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--accent-ink)]">
              DEV · {location.pathname}
            </span>
          )}
          <Link
            to="/app/admin"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border bg-[var(--signal-soft)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--signal-ink)] hover:opacity-90"
            title="点击查看加密与权限设置"
          >
            <Lock className="h-3 w-3" />
            已加密
          </Link>
          <Link
            to="/preview/demo-token"
            className="hidden xl:inline-flex items-center gap-1 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--ink-2)] hover:bg-[var(--bg-subtle)]"
            title="预览只读链接"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            预览链接
          </Link>
          <button
            onClick={(e) => toggleLightDark({ x: e.clientX, y: e.clientY })}
            className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] text-[var(--ink-2)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
            title={isDark ? "切换到亮色" : "切换到暗色"}
            aria-label="切换亮暗模式"
          >
            <SunMoon className="h-4 w-4" />
          </button>
          <button
            onClick={() => setStudioOpen(true)}
            className="flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-2.5 text-[12px] font-medium text-[var(--ink)] hover:border-[var(--accent)]/50 hover:text-[var(--accent-ink)]"
            title="打开外观工坊（快捷键 T）"
          >
            <Palette className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="hidden sm:inline">外观</span>
          </button>
        </div>
      </header>

      {/* 主体：左侧带文字标签导航轨 + 内容工作区 */}
      <div className="relative z-10 flex flex-1 min-h-0 overflow-hidden">
        <nav className="flex w-[64px] shrink-0 flex-col items-center justify-between border-r bg-[var(--bg-surface)] py-2.5">
          <div className="flex w-full flex-col items-center gap-1 px-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onMouseEnter={() => {
                    const loader = PREFETCH_MAP[item.to];
                    if (loader) void loader();
                  }}
                  className={({ isActive }) =>
                    cn(
                      "group relative flex w-full flex-col items-center justify-center gap-1 rounded-[var(--radius-sm)] py-2 text-[10.5px] font-medium transition-colors",
                      isActive
                        ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                        : "text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="nav-active-pill"
                          transition={{ type: "spring", stiffness: 450, damping: 36 }}
                          className="absolute -left-1.5 top-2 bottom-2 w-1 rounded-r-full bg-[var(--accent)]"
                        />
                      )}
                      <Icon className="h-[19px] w-[19px]" />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>

          <div className="flex w-full flex-col items-center gap-2 px-1.5">
            <Link
              to="/"
              className="flex w-full flex-col items-center gap-1 rounded-[var(--radius-sm)] py-1.5 text-[10px] text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
              title="返回宣传首页"
            >
              <Home className="h-4 w-4" />
              <span>首页</span>
            </Link>
            <Link
              to="/login"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2563eb] text-[12px] font-semibold text-white ring-2 ring-[var(--bg-surface)] hover:opacity-90"
              title="林知遥 · 点击切换账号"
            >
              林
            </Link>
          </div>
        </nav>

        <main className="relative flex-1 min-w-0 min-h-0 overflow-hidden">{children}</main>
      </div>

      <ThemeStudio />
      <CommandPalette />
    </div>
  );
}
