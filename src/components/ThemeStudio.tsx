import { useRef, useState } from "react";
import { Drawer } from "vaul";
import { Check, Code2, Cpu, Download, RotateCcw, SlidersHorizontal, Sparkles, Upload, X } from "lucide-react";
import { Switch } from "@/components/ui/Switch";
import type { FxTierPreference } from "@/lib/gpuTier";
import { THEME_PRESETS, useTheme } from "@/lib/theme";
import { cn, copyToClipboard } from "@/lib/utils";

const ACCENT_SWATCHES = [
  { name: "默认", hex: "" },
  { name: "星海蓝", hex: "#2563eb" },
  { name: "翡翠绿", hex: "#059669" },
  { name: "晨光橙", hex: "#c95212" },
  { name: "鸢尾紫", hex: "#7c3aed" },
  { name: "绛红", hex: "#dc2626" },
];

export function ThemeStudio() {
  const {
    config,
    gpuInfo,
    effectiveFxTier,
    update,
    reset,
    exportJson,
    importJson,
    studioOpen,
    setStudioOpen,
    toast,
  } = useTheme();
  const [tab, setTab] = useState<"style" | "css" | "json">("style");
  const [jsonDraft, setJsonDraft] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    const text = exportJson();
    const ok = await copyToClipboard(text);
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `axiqra-theme-${config.preset}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast(ok ? "已导出主题 JSON 并复制到剪贴板" : "已下载主题 JSON 文件");
  };

  const handleImportText = () => {
    const res = importJson(jsonDraft);
    if (res.ok) {
      toast("主题配置已生效");
      setJsonDraft("");
    } else {
      toast(`导入失败：${res.error}`);
    }
  };

  return (
    <Drawer.Root open={studioOpen} onOpenChange={setStudioOpen} direction="right">
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/25" />
        <Drawer.Content
          className="fixed right-3 top-3 bottom-3 z-50 flex w-[348px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-[var(--radius-lg)] border shadow-[var(--shadow-float)] ax-glass-float outline-none"
          style={{
            backgroundColor: "color-mix(in srgb, var(--bg-surface) 95%, transparent)",
            backdropFilter: "blur(max(12px, var(--glass-blur)))",
            WebkitBackdropFilter: "blur(max(12px, var(--glass-blur)))",
          }}
        >
          <Drawer.Title className="sr-only">外观设置</Drawer.Title>
          <Drawer.Description className="sr-only">切换预设、调整参数、覆盖 CSS 或导入导出 JSON</Drawer.Description>
            <div className="flex items-center justify-between border-b px-4 py-3.5">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-[14px] font-semibold leading-tight">外观设置</h2>
                  <p className="text-[11px] text-[var(--ink-muted)]">实时生效 · 快捷键 T</p>
                </div>
              </div>
              <button
                onClick={() => setStudioOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
                aria-label="关闭外观工坊"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-1 border-b px-3 py-2">
              {[
                { id: "style" as const, label: "风格与参数", icon: SlidersHorizontal },
                { id: "css" as const, label: "自定义 CSS", icon: Code2 },
                { id: "json" as const, label: "导入导出", icon: Download },
              ].map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setTab(item.id);
                      if (item.id === "json" && !jsonDraft) setJsonDraft(exportJson());
                    }}
                    className={cn(
                      "flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[12px] font-medium transition-colors",
                      active
                        ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                        : "text-[var(--ink-2)] hover:bg-[var(--bg-subtle)]",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-5">
              {tab === "style" && (
                <>
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-[var(--ink-2)]">主题预设</span>
                      <span className="text-[11px] text-[var(--ink-muted)]">3 亮 · 4 暗</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {THEME_PRESETS.map((p) => {
                        const selected = config.preset === p.id;
                        return (
                          <button
                            key={p.id}
                            onClick={(e) =>
                              update({ preset: p.id, accentOverride: "" }, { x: e.clientX, y: e.clientY })
                            }
                            className={cn(
                              "group relative flex flex-col gap-1.5 rounded-[var(--radius-sm)] border p-2.5 text-left transition-all",
                              p.showcase && "col-span-2",
                              selected
                                ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                                : "bg-[var(--bg-elevated)] hover:border-[var(--line-strong)]",
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1">
                                {p.swatches.map((sw, i) => (
                                  <span
                                    key={i}
                                    className="h-3.5 w-3.5 rounded-full border border-black/10"
                                    style={{ backgroundColor: sw }}
                                  />
                                ))}
                                {p.showcase && (
                                  <span className="ml-1.5 rounded-full bg-gradient-to-r from-[#38bdf8]/20 to-[#a855f7]/25 px-1.5 py-0.2 text-[9.5px] font-semibold text-[var(--accent-ink)]">
                                    WebGL 极光
                                  </span>
                                )}
                              </div>
                              {selected && <Check className="h-3.5 w-3.5 text-[var(--accent)]" />}
                            </div>
                            <div>
                              <div className="text-[12.5px] font-semibold text-[var(--ink)]">{p.name}</div>
                              <div className="text-[10.5px] leading-snug text-[var(--ink-muted)]">
                                {p.showcase ? p.desc : p.mode === "light" ? "浅色" : "深色"}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* 实时显卡能力检测与画质档位 */}
                  <section className="space-y-2 rounded-[12px] border bg-[var(--bg-elevated)] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--ink)]">
                        <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" />
                        特效画质档位
                      </span>
                      <span className="rounded-full bg-[var(--signal-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--signal-ink)]">
                        当前: {effectiveFxTier === "ultra" ? "极致" : effectiveFxTier === "balanced" ? "均衡" : "省电"}
                      </span>
                    </div>
                    <p className="truncate text-[10.5px] text-[var(--ink-muted)]" title={gpuInfo.renderer}>
                      {gpuInfo.renderer} · WebGL{gpuInfo.webglVersion || "无"} · {gpuInfo.cores} 核
                    </p>
                    <div className="grid grid-cols-4 gap-1 rounded-full bg-[var(--bg-subtle)] p-0.5 text-[11px]">
                      {(
                        [
                          { id: "auto", label: "自动" },
                          { id: "ultra", label: "极致" },
                          { id: "balanced", label: "均衡" },
                          { id: "lite", label: "省电" },
                        ] as Array<{ id: FxTierPreference; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={(e) => update({ fxTier: opt.id }, { x: e.clientX, y: e.clientY })}
                          className={cn(
                            "rounded-full py-1 font-medium transition-colors",
                            config.fxTier === opt.id
                              ? "bg-[var(--bg-surface)] text-[var(--ink)] shadow-xs"
                              : "text-[var(--ink-muted)] hover:text-[var(--ink)]",
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[10.5px] text-[var(--ink-muted)]">{gpuInfo.reason}</p>
                  </section>

                  <section className="space-y-2">
                    <span className="text-[12px] font-semibold text-[var(--ink-2)]">主强调色</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {ACCENT_SWATCHES.map((sw) => {
                        const active = config.accentOverride === sw.hex;
                        return (
                          <button
                            key={sw.name}
                            onClick={() => update({ accentOverride: sw.hex })}
                            className={cn(
                              "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] transition-all",
                              active
                                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)] font-medium"
                                : "bg-[var(--bg-elevated)] text-[var(--ink-2)] hover:border-[var(--line-strong)]",
                            )}
                          >
                            {sw.hex ? (
                              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: sw.hex }} />
                            ) : (
                              <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-tr from-[var(--accent)] to-[var(--signal)]" />
                            )}
                            {sw.name}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className="space-y-3">
                    <span className="text-[12px] font-semibold text-[var(--ink-2)]">光学与排版</span>
                    <SliderRow
                      label="浮栏玻璃模糊"
                      value={config.glassBlur}
                      min={0}
                      max={28}
                      step={1}
                      display={`${config.glassBlur}px`}
                      onChange={(v) => update({ glassBlur: v })}
                    />
                    <SliderRow
                      label="浮栏通透度"
                      value={config.glassAlpha}
                      min={0.62}
                      max={1}
                      step={0.02}
                      display={`${Math.round(config.glassAlpha * 100)}%`}
                      onChange={(v) => update({ glassAlpha: v })}
                    />
                    <SliderRow
                      label="环境微光强度"
                      value={config.auraOpacity}
                      min={0}
                      max={1}
                      step={0.04}
                      display={`${Math.round(config.auraOpacity * 100)}%`}
                      onChange={(v) => update({ auraOpacity: v })}
                    />
                    <SliderRow
                      label="全局圆角"
                      value={config.radiusBase}
                      min={4}
                      max={20}
                      step={1}
                      display={`${config.radiusBase}px`}
                      onChange={(v) => update({ radiusBase: v })}
                    />
                    <SliderRow
                      label="界面字号"
                      value={config.uiPx}
                      min={12.5}
                      max={16}
                      step={0.5}
                      display={`${config.uiPx}px`}
                      onChange={(v) => update({ uiPx: v })}
                    />
                    <SliderRow
                      label="动效速度"
                      value={config.motionSpeed}
                      min={0.4}
                      max={2}
                      step={0.1}
                      display={`${config.motionSpeed.toFixed(1)}×`}
                      onChange={(v) => update({ motionSpeed: v })}
                    />
                  </section>

                  <section className="space-y-2 border-t pt-3.5">
                    <span className="text-[12px] font-semibold text-[var(--ink-2)]">体验与无障碍</span>
                    <ToggleRow
                      label="开发者详情"
                      desc="显示接口路径、工具代号与技术编号"
                      checked={config.devMode}
                      onChange={(v) => update({ devMode: v })}
                    />
                    <ToggleRow
                      label="降低透明度"
                      desc="关闭玻璃模糊与环境微光，提升对比度"
                      checked={config.reducedTransparency}
                      onChange={(v) => update({ reducedTransparency: v })}
                    />
                    <ToggleRow
                      label="减弱动态效果"
                      desc="暂停光束与弹簧过渡动画"
                      checked={config.reducedMotion}
                      onChange={(v) => update({ reducedMotion: v })}
                    />
                  </section>
                </>
              )}

              {tab === "css" && (
                <div className="space-y-3">
                  <p className="text-[12px] leading-relaxed text-[var(--ink-muted)]">
                    自定义样式会直接注入到当前页面的 <code className="rounded bg-[var(--bg-code)] px-1">#axiqra-user-css</code>，支持覆盖任意语义变量（如{" "}
                    <code className="rounded bg-[var(--bg-code)] px-1">--accent</code>、
                    <code className="rounded bg-[var(--bg-code)] px-1">--radius-base</code>）。
                  </p>
                  <textarea
                    value={config.customCss}
                    onChange={(e) => update({ customCss: e.target.value })}
                    placeholder={`:root {\n  --accent: #0e7c7b;\n  --radius-base: 16px;\n}`}
                    className="h-64 w-full resize-none rounded-[var(--radius-sm)] border bg-[var(--bg-code)] p-3 font-mono text-[12px] text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                  />
                  <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                    <span>输入即刻生效并自动保存在本机</span>
                    <button
                      onClick={() => update({ customCss: "" })}
                      className="text-[var(--accent-ink)] hover:underline"
                    >
                      清空 CSS
                    </button>
                  </div>
                </div>
              )}

              {tab === "json" && (
                <div className="space-y-3">
                  <p className="text-[12px] leading-relaxed text-[var(--ink-muted)]">
                    导出当前主题 JSON（Schema v1）发给同事，或粘贴他人分享的配置一键套用。
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={handleExport}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent)] px-3 py-2 text-[12.5px] font-medium text-[var(--ink-on-accent)] hover:opacity-92"
                    >
                      <Download className="h-3.5 w-3.5" />
                      导出并复制
                    </button>
                    <button
                      onClick={() => fileRef.current?.click()}
                      className="flex items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-3 py-2 text-[12.5px] font-medium text-[var(--ink)] hover:bg-[var(--bg-subtle)]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      选文件
                    </button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const text = await file.text();
                        const res = importJson(text);
                        toast(res.ok ? "已导入主题文件" : `导入失败：${res.error}`);
                        e.target.value = "";
                      }}
                    />
                  </div>
                  <textarea
                    value={jsonDraft}
                    onChange={(e) => setJsonDraft(e.target.value)}
                    placeholder="粘贴主题 JSON 配置…"
                    className="h-56 w-full resize-none rounded-[var(--radius-sm)] border bg-[var(--bg-code)] p-3 font-mono text-[11.5px] text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    onClick={handleImportText}
                    disabled={!jsonDraft.trim()}
                    className="w-full rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] py-2 text-[12.5px] font-medium text-[var(--ink)] transition-colors hover:bg-[var(--bg-subtle)] disabled:opacity-45"
                  >
                    应用文本框中的配置
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t px-4 py-3">
              <button
                onClick={() => {
                  reset();
                  toast("已恢复默认瓷白主题");
                }}
                className="flex items-center gap-1.5 text-[12px] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                恢复默认
              </button>
              <span className="font-mono text-[10.5px] text-[var(--ink-muted)]">schema v1</span>
            </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[12px]">
        <span className="text-[var(--ink-2)]">{label}</span>
        <span className="font-mono text-[11.5px] text-[var(--ink-muted)] tabular-nums">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[var(--bg-subtle)] accent-[var(--accent)]"
      />
    </div>
  );
}

function ToggleRow({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-3 py-2 text-left">
      <div>
        <div className="text-[12.5px] font-medium text-[var(--ink)]">{label}</div>
        <div className="text-[11px] text-[var(--ink-muted)]">{desc}</div>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} ariaLabel={label} />
    </div>
  );
}
