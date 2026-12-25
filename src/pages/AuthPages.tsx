import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Check, KeyRound, Lock, Mail, ShieldCheck, SunMoon, User } from "lucide-react";
import { AgentIcon } from "@/components/AgentAvatar";
import { AgentSilkRibbon, MODEL_RIBBONS } from "@/components/canvas/agentBrandTheme";
import { useTheme } from "@/lib/theme";

const loginSchema = z.object({
  email: z.string().email("请输入有效的邮箱地址"),
  password: z.string().min(6, "密码至少需要 6 个字符"),
});

const registerSchema = z.object({
  name: z.string().min(2, "姓名至少 2 个字符"),
  email: z.string().email("请输入有效的邮箱地址"),
  password: z.string().min(8, "密码至少 8 位字符"),
  inviteCode: z.string().optional(),
});

const forgotSchema = z.object({
  email: z.string().email("请输入有效的邮箱地址"),
});

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const { toggleLightDark, config } = useTheme();
  return (
    <div className={`relative grid min-h-screen lg:grid-cols-[1.08fr_0.92fr] ${config.preset === "aurora-quantum" ? "bg-transparent" : "bg-[var(--bg-canvas)]"}`}>
      <div className="ax-aura" />

      {/* 左侧丝带视觉舞台（与宣传首页一脉相承） */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r bg-[var(--bg-surface)] p-10 xl:p-14 lg:flex ax-dot-grid">
        <AgentSilkRibbon idSuffix="auth-left" ribbon={MODEL_RIBBONS.gemini} />

        <Link to="/" className="relative z-10 flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--accent)] text-[14px] font-extrabold text-[var(--ink-on-accent)] shadow-sm">
            A
          </div>
          <span className="text-[16px] font-extrabold tracking-tight">AXIQRA</span>
        </Link>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border bg-[var(--bg-elevated)]/90 px-3 py-1 text-[11.5px] font-semibold text-[var(--ink-2)] backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--signal)] ax-pulse-dot" />
            <span>双内核工作台 · 知识库 × 多智能体编排</span>
          </div>

          <h2 className="text-[38px] font-extrabold leading-[1.12] tracking-[-0.03em]">
            人、知识与智能体
            <br />
            <span className="ax-text-shimmer bg-gradient-to-r from-[#d96b43] via-[#4f6ef7] to-[#0d9488] bg-clip-text text-transparent">
              在同一秩序下协同
            </span>
          </h2>

          <p className="text-[14.5px] leading-relaxed text-[var(--ink-2)]">
            统一管理团队成员、多智能体模型节点、版本化知识文档与 72 小时只读外链。
          </p>

          {/* 迷你实时协作示意卡 */}
          <div className="overflow-hidden rounded-[18px] border bg-[var(--bg-elevated)]/92 p-4 shadow-[var(--shadow-float)] backdrop-blur-sm">
            <div className="mb-3 flex items-center justify-between text-[11px] font-semibold text-[var(--ink-muted)]">
              <span>协作室实时挂载模型</span>
              <span className="rounded-full bg-[var(--signal-soft)] px-2 py-0.5 text-[10px] text-[var(--signal-ink)]">
                SM2 / SM4 已加密
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              {[
                { brand: "claude" as const, name: "Claude", who: "林知遥" },
                { brand: "openai" as const, name: "Codex", who: "林知遥" },
                { brand: "gemini" as const, name: "Gemini", who: "陈明轩" },
                { brand: "deepseek" as const, name: "DeepSeek", who: "苏清禾" },
              ].map((m) => (
                <div
                  key={m.brand}
                  className="flex flex-col items-center gap-1.5 rounded-[12px] border bg-[var(--bg-surface)] py-3 px-2"
                >
                  <AgentIcon brand={m.brand} size={20} />
                  <span className="text-[11px] font-bold">{m.name}</span>
                  <span className="text-[10px] text-[var(--ink-muted)]">{m.who}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-[var(--ink-muted)]">
          <span className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-[var(--signal)]" />
            团队切换与受邀加入
          </span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
            第三方客户端授权确认
          </span>
        </div>
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center p-6 sm:p-10">
        <button
          onClick={(e) => toggleLightDark({ x: e.clientX, y: e.clientY })}
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border bg-[var(--bg-elevated)] text-[var(--ink-2)] hover:text-[var(--ink)]"
          title="切换亮暗"
        >
          <SunMoon className="h-4 w-4" />
        </button>

        <div
          className="w-full max-w-[420px] rounded-[20px] border bg-[var(--bg-surface)] p-7 shadow-[var(--shadow-float)] sm:p-8"
          data-trust-zone
        >
          <div className="mb-6">
            <h1 className="text-[22px] font-bold tracking-tight">{title}</h1>
            <p className="mt-1.5 text-[13px] text-[var(--ink-muted)]">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const { toast } = useTheme();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "lin.zhiyao@axiqra.team", password: "••••••••••" },
  });

  return (
    <AuthShell title="登录" subtitle="进入 AXIQRA 工作空间。">
      <form
        className="space-y-4"
        onSubmit={handleSubmit(() => {
          toast("已进入工作空间「星启科技团队」");
          navigate("/app/chat");
        })}
        noValidate
      >
        <div className="space-y-1.5">
          <label className="text-[12.5px] font-medium text-[var(--ink-2)]">邮箱</label>
          <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-3 py-2 focus-within:border-[var(--accent)]">
            <Mail className="h-4 w-4 text-[var(--ink-muted)]" />
            <input type="email" {...register("email")} className="flex-1 bg-transparent text-[13.5px] outline-none" />
          </div>
          {errors.email && <p className="text-[11.5px] text-[var(--danger)]">{errors.email.message}</p>}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[12.5px] font-medium text-[var(--ink-2)]">密码</label>
            <Link to="/forgot-password" className="text-[12px] text-[var(--accent-ink)] hover:underline">
              忘记密码
            </Link>
          </div>
          <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-3 py-2 focus-within:border-[var(--accent)]">
            <KeyRound className="h-4 w-4 text-[var(--ink-muted)]" />
            <input type="password" {...register("password")} className="flex-1 bg-transparent text-[13.5px] outline-none" />
          </div>
          {errors.password && <p className="text-[11.5px] text-[var(--danger)]">{errors.password.message}</p>}
        </div>
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] py-2.5 text-[13.5px] font-semibold text-[var(--ink-on-accent)] hover:opacity-92"
        >
          进入工作台
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-5 flex items-center justify-between border-t pt-4 text-[12.5px] text-[var(--ink-muted)]">
        <span>没有账号？</span>
        <Link to="/register" className="font-medium text-[var(--accent-ink)] hover:underline">
          注册
        </Link>
      </div>
      <div className="mt-3 text-center">
        <Link to="/oauth/consent" className="text-[11.5px] text-[var(--ink-muted)] hover:text-[var(--ink)]">
          授权确认页 →
        </Link>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { toast } = useTheme();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
  });

  return (
    <AuthShell title="注册" subtitle="创建团队账号。">
      <form
        className="space-y-4"
        onSubmit={handleSubmit(() => {
          toast("注册完成，已进入工作台");
          navigate("/app/chat");
        })}
        noValidate
      >
        <div className="space-y-1.5">
          <label className="text-[12.5px] font-medium text-[var(--ink-2)]">姓名</label>
          <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-3 py-2 focus-within:border-[var(--accent)]">
            <User className="h-4 w-4 text-[var(--ink-muted)]" />
            <input {...register("name")} placeholder="林知遥" className="flex-1 bg-transparent text-[13.5px] outline-none" />
          </div>
          {errors.name && <p className="text-[11.5px] text-[var(--danger)]">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <label className="text-[12.5px] font-medium text-[var(--ink-2)]">邮箱</label>
          <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-3 py-2 focus-within:border-[var(--accent)]">
            <Mail className="h-4 w-4 text-[var(--ink-muted)]" />
            <input type="email" {...register("email")} placeholder="you@company.com" className="flex-1 bg-transparent text-[13.5px] outline-none" />
          </div>
          {errors.email && <p className="text-[11.5px] text-[var(--danger)]">{errors.email.message}</p>}
        </div>
        <div className="space-y-1.5">
          <label className="text-[12.5px] font-medium text-[var(--ink-2)]">密码</label>
          <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-3 py-2 focus-within:border-[var(--accent)]">
            <KeyRound className="h-4 w-4 text-[var(--ink-muted)]" />
            <input type="password" {...register("password")} placeholder="至少 8 位" className="flex-1 bg-transparent text-[13.5px] outline-none" />
          </div>
          {errors.password && <p className="text-[11.5px] text-[var(--danger)]">{errors.password.message}</p>}
        </div>
        <div className="space-y-1.5">
          <label className="text-[12.5px] font-medium text-[var(--ink-2)]">邀请码（可选）</label>
          <input
            {...register("inviteCode")}
            placeholder="加入已有团队时填写"
            className="w-full rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-3 py-2 text-[13.5px] outline-none focus:border-[var(--accent)]"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-full bg-[var(--accent)] py-2.5 text-[13.5px] font-semibold text-[var(--ink-on-accent)] hover:opacity-92"
        >
          创建账号
        </button>
      </form>
      <div className="mt-5 flex items-center justify-between border-t pt-4 text-[12.5px] text-[var(--ink-muted)]">
        <span>已有账号？</span>
        <Link to="/login" className="font-medium text-[var(--accent-ink)] hover:underline">
          返回登录
        </Link>
      </div>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  });

  return (
    <AuthShell title="找回密码" subtitle="发送一次性重置链接至邮箱。">
      {sent ? (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--signal-soft)] text-[var(--signal)]">
            <Check className="h-6 w-6" />
          </div>
          <p className="text-[13.5px] text-[var(--ink-2)]">重置邮件已发送，请在 15 分钟内完成重置。</p>
          <Link to="/login" className="inline-block rounded-full border px-4 py-2 text-[13px] font-medium hover:bg-[var(--bg-subtle)]">
            返回登录
          </Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit(() => setSent(true))} noValidate>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-3 py-2 focus-within:border-[var(--accent)]">
              <Mail className="h-4 w-4 text-[var(--ink-muted)]" />
              <input type="email" {...register("email")} placeholder="输入注册邮箱" className="flex-1 bg-transparent text-[13.5px] outline-none" />
            </div>
            {errors.email && <p className="text-[11.5px] text-[var(--danger)]">{errors.email.message}</p>}
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-[var(--accent)] py-2.5 text-[13.5px] font-semibold text-[var(--ink-on-accent)] hover:opacity-92"
          >
            发送链接
          </button>
          <Link to="/login" className="block text-center text-[12.5px] text-[var(--ink-muted)] hover:text-[var(--ink)]">
            返回登录
          </Link>
        </form>
      )}
    </AuthShell>
  );
}

export function OAuthConsentPage() {
  const navigate = useNavigate();
  const { toast } = useTheme();
  const [scopes, setScopes] = useState({ kbRead: true, orchPost: true, memberRead: false });

  return (
    <AuthShell title="应用授权" subtitle="确认是否允许此应用访问团队数据。">
      <div className="mb-5 flex items-center gap-3 rounded-[var(--radius-md)] border bg-[var(--bg-subtle)]/70 p-3.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border bg-[var(--bg-elevated)]">
          <AgentIcon brand="claude" size={22} />
        </div>
        <div>
          <div className="text-[13.5px] font-semibold">桌面协作客户端</div>
          <div className="text-[11.5px] text-[var(--ink-muted)]">请求连接「星启科技团队」</div>
        </div>
      </div>

      <div className="mb-6 space-y-2.5">
        {[
          { key: "kbRead" as const, label: "读取有权访问的知识文档", desc: "不包含未解锁的加密资料" },
          { key: "orchPost" as const, label: "发送协作消息与草稿", desc: "高敏操作需本人确认" },
          { key: "memberRead" as const, label: "读取成员与部门目录", desc: "仅限公开名片信息" },
        ].map((item) => {
          const checked = scopes[item.key];
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setScopes((s) => ({ ...s, [item.key]: !s[item.key] }))}
              className="flex w-full items-start gap-2.5 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] p-3 text-left hover:border-[var(--line-strong)]"
            >
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                  checked ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--line-strong)]"
                }`}
              >
                {checked && <Check className="h-3 w-3" />}
              </span>
              <div>
                <div className="text-[12.5px] font-medium">{item.label}</div>
                <div className="text-[11px] text-[var(--ink-muted)]">{item.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex gap-2.5">
        <button
          onClick={() => {
            toast("已拒绝授权");
            navigate("/app/admin");
          }}
          className="flex-1 rounded-full border bg-[var(--bg-elevated)] py-2.5 text-[13px] font-medium hover:bg-[var(--bg-subtle)]"
        >
          拒绝
        </button>
        <button
          onClick={() => {
            toast("授权成功");
            navigate("/app/chat");
          }}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] py-2.5 text-[13px] font-semibold text-[var(--ink-on-accent)] hover:opacity-92"
        >
          <ShieldCheck className="h-4 w-4" />
          允许
        </button>
      </div>
    </AuthShell>
  );
}
