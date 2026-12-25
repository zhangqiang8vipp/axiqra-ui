import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { toast as sonnerToast } from "sonner";
import {
  detectGpuInfo,
  resolveEffectiveFxTier,
  type FxTier,
  type FxTierPreference,
  type GpuInfo,
} from "@/lib/gpuTier";

export type ThemePresetId =
  | "porcelain-light"
  | "obsidian-dark"
  | "drafting-light"
  | "aurora-dark"
  | "daylight-light"
  | "monolith-dark"
  | "aurora-quantum";

export interface ThemePresetMeta {
  id: ThemePresetId;
  name: string;
  mode: "light" | "dark";
  desc: string;
  swatches: [string, string, string];
  showcase?: boolean;
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  {
    id: "porcelain-light",
    name: "曜石瓷白",
    mode: "light",
    desc: "清透旗舰亮色，默认工作台观感",
    swatches: ["#f6f7f9", "#2563eb", "#059669"],
  },
  {
    id: "obsidian-dark",
    name: "黑曜光学",
    mode: "dark",
    desc: "沉稳高对比暗色，聚焦代码与协作",
    swatches: ["#090a0e", "#3b82f6", "#10b981"],
  },
  {
    id: "drafting-light",
    name: "晨雾纸本",
    mode: "light",
    desc: "温润纸质感，适合长文阅读与审校",
    swatches: ["#f4f1ea", "#c95212", "#0e7c7b"],
  },
  {
    id: "aurora-dark",
    name: "星夜深蓝",
    mode: "dark",
    desc: "深海青蓝微光，适合多智能体编排",
    swatches: ["#070b14", "#56b2ff", "#2dd4bf"],
  },
  {
    id: "daylight-light",
    name: "暖砂护眼",
    mode: "light",
    desc: "柔和米砂底色，长时间浏览更舒适",
    swatches: ["#eee6d6", "#a64a1c", "#2c6e49"],
  },
  {
    id: "monolith-dark",
    name: "极简点阵",
    mode: "dark",
    desc: "纯粹黑白灰与克制赤红强调",
    swatches: ["#070708", "#ef4444", "#e4e4e7"],
  },
  {
    id: "aurora-quantum",
    name: "极光量子",
    mode: "dark",
    desc: "WebGL 极光着色器与全套流光动效，按显卡自动分档",
    swatches: ["#03050c", "#38bdf8", "#a855f7"],
    showcase: true,
  },
];

export interface ThemeConfigV1 {
  schemaVersion: 1;
  preset: ThemePresetId;
  accentOverride: string;
  glassBlur: number;
  glassAlpha: number;
  auraOpacity: number;
  radiusBase: number;
  uiPx: number;
  motionSpeed: number;
  reducedTransparency: boolean;
  reducedMotion: boolean;
  fxTier: FxTierPreference;
  customCss: string;
  devMode: boolean;
}

export const DEFAULT_THEME_CONFIG: ThemeConfigV1 = {
  schemaVersion: 1,
  preset: "porcelain-light",
  accentOverride: "",
  glassBlur: 14,
  glassAlpha: 0.86,
  auraOpacity: 0.72,
  radiusBase: 12,
  uiPx: 14,
  motionSpeed: 1,
  reducedTransparency: false,
  reducedMotion: false,
  fxTier: "auto",
  customCss: "",
  devMode: false,
};

const STORAGE_KEY = "axiqra.ui.theme.v1";

function loadInitialTheme(): ThemeConfigV1 {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ThemeConfigV1>;
    if (parsed.schemaVersion !== 1) return DEFAULT_THEME_CONFIG;
    const presetValid = THEME_PRESETS.some((p) => p.id === parsed.preset);
    const tierValid =
      parsed.fxTier === "auto" ||
      parsed.fxTier === "ultra" ||
      parsed.fxTier === "balanced" ||
      parsed.fxTier === "lite";
    return {
      ...DEFAULT_THEME_CONFIG,
      ...parsed,
      preset: presetValid ? (parsed.preset as ThemePresetId) : DEFAULT_THEME_CONFIG.preset,
      fxTier: tierValid ? parsed.fxTier! : "auto",
    };
  } catch {
    return DEFAULT_THEME_CONFIG;
  }
}

function applyThemeToDocument(cfg: ThemeConfigV1, effectiveTier: FxTier) {
  const root = document.documentElement;
  root.dataset.preset = cfg.preset;
  root.dataset.axiqraThemeSchema = "1";
  root.dataset.fxTier = cfg.reducedMotion ? "lite" : effectiveTier;
  root.dataset.reducedTransparency = cfg.reducedTransparency ? "true" : "false";
  root.dataset.reducedMotion = cfg.reducedMotion ? "true" : "false";

  root.style.setProperty("--glass-blur", `${cfg.glassBlur}px`);
  root.style.setProperty("--glass-alpha", `${cfg.glassAlpha}`);
  root.style.setProperty("--aura-opacity", `${cfg.auraOpacity}`);
  root.style.setProperty("--radius-base", `${cfg.radiusBase}px`);
  root.style.setProperty("--ui-px", `${cfg.uiPx}px`);
  root.style.setProperty("--motion-speed", `${cfg.motionSpeed}`);

  if (cfg.accentOverride && /^#[0-9a-fA-F]{6}$/.test(cfg.accentOverride.trim())) {
    const hex = cfg.accentOverride.trim();
    root.style.setProperty("--accent", hex);
    root.style.setProperty("--accent-ink", hex);
    root.style.setProperty("--accent-soft", `color-mix(in srgb, ${hex} 12%, transparent)`);
  } else {
    root.style.removeProperty("--accent");
    root.style.removeProperty("--accent-ink");
    root.style.removeProperty("--accent-soft");
  }

  let styleEl = document.getElementById("axiqra-user-css") as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = "axiqra-user-css";
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = cfg.customCss || "";
}

type OriginPoint = { x: number; y: number };

interface ThemeContextValue {
  config: ThemeConfigV1;
  currentPreset: ThemePresetMeta;
  isDark: boolean;
  gpuInfo: GpuInfo;
  effectiveFxTier: FxTier;
  update: (patch: Partial<ThemeConfigV1>, origin?: OriginPoint) => void;
  toggleLightDark: (origin?: OriginPoint) => void;
  reset: () => void;
  exportJson: () => string;
  importJson: (jsonText: string) => { ok: boolean; error?: string };
  studioOpen: boolean;
  setStudioOpen: (open: boolean) => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  toast: (msg: string) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<ThemeConfigV1>(() => loadInitialTheme());
  const [studioOpen, setStudioOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const lastPointerRef = useRef<OriginPoint>({ x: 0, y: 0 });
  const gpuInfo = useMemo(() => detectGpuInfo(), []);
  const effectiveFxTier = useMemo<FxTier>(
    () => (config.reducedMotion ? "lite" : resolveEffectiveFxTier(config.fxTier, gpuInfo)),
    [config.fxTier, config.reducedMotion, gpuInfo],
  );

  // 被动记录最近一次点击坐标，用于圆形波纹扩散主题切换（包括快捷键切换）
  useEffect(() => {
    lastPointerRef.current = { x: window.innerWidth * 0.5, y: 32 };
    const onPointerDown = (e: PointerEvent) => {
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("pointerdown", onPointerDown, { passive: true, capture: true });
    return () => window.removeEventListener("pointerdown", onPointerDown, { capture: true });
  }, []);

  useEffect(() => {
    applyThemeToDocument(config, effectiveFxTier);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // 忽略无痕模式或配额限制
    }
  }, [config, effectiveFxTier]);

  /** 丝滑圆形扩散过渡切换主题（View Transitions API + 优雅回退渐变） */
  const runWithThemeTransition = useCallback(
    (mutate: (prev: ThemeConfigV1) => ThemeConfigV1, explicitOrigin?: OriginPoint, animate = true) => {
      const root = document.documentElement;
      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> };
      };

      const canViewTransition =
        animate &&
        !config.reducedMotion &&
        typeof doc.startViewTransition === "function" &&
        !window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

      if (!canViewTransition) {
        root.classList.add("ax-theme-fade");
        setConfig(mutate);
        window.setTimeout(() => root.classList.remove("ax-theme-fade"), 420);
        return;
      }

      const pt = explicitOrigin ?? lastPointerRef.current;
      const maxR = Math.hypot(
        Math.max(pt.x, window.innerWidth - pt.x),
        Math.max(pt.y, window.innerHeight - pt.y),
      );
      root.style.setProperty("--vt-x", `${Math.round(pt.x)}px`);
      root.style.setProperty("--vt-y", `${Math.round(pt.y)}px`);
      root.style.setProperty("--vt-r", `${Math.ceil(maxR)}px`);

      const vt = doc.startViewTransition!(() => {
        flushSync(() => {
          setConfig((prev) => {
            const next = mutate(prev);
            const tier = next.reducedMotion ? "lite" : resolveEffectiveFxTier(next.fxTier, gpuInfo);
            applyThemeToDocument(next, tier);
            return next;
          });
        });
      });

      vt.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${pt.x}px ${pt.y}px)`,
                `circle(${Math.ceil(maxR)}px at ${pt.x}px ${pt.y}px)`,
              ],
            },
            {
              duration: 580,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {
          // 忽略浏览器中断并发切换
        });
    },
    [config.reducedMotion, gpuInfo],
  );

  const update = useCallback(
    (patch: Partial<ThemeConfigV1>, origin?: OriginPoint) => {
      const isPresetOrTier = patch.preset !== undefined || patch.fxTier !== undefined;
      if (isPresetOrTier) {
        runWithThemeTransition((prev) => ({ ...prev, ...patch }), origin, true);
      } else {
        setConfig((prev) => ({ ...prev, ...patch }));
      }
    },
    [runWithThemeTransition],
  );

  const currentPreset = useMemo(
    () => THEME_PRESETS.find((p) => p.id === config.preset) ?? THEME_PRESETS[0],
    [config.preset],
  );

  const toggleLightDark = useCallback(
    (origin?: OriginPoint) => {
      runWithThemeTransition(
        (prev) => {
          const meta = THEME_PRESETS.find((p) => p.id === prev.preset) ?? THEME_PRESETS[0];
          const next: ThemePresetId =
            meta.mode === "light"
              ? prev.preset === "drafting-light"
                ? "aurora-dark"
                : "obsidian-dark"
              : prev.preset === "aurora-dark"
                ? "drafting-light"
                : "porcelain-light";
          return { ...prev, preset: next };
        },
        origin,
        true,
      );
    },
    [runWithThemeTransition],
  );

  const reset = useCallback(() => {
    runWithThemeTransition(() => DEFAULT_THEME_CONFIG, undefined, true);
  }, [runWithThemeTransition]);

  const exportJson = useCallback(() => JSON.stringify(config, null, 2), [config]);

  const importJson = useCallback(
    (jsonText: string) => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<ThemeConfigV1>;
        if (!parsed || typeof parsed !== "object") {
          return { ok: false, error: "JSON 内容必须是对象" };
        }
        if (parsed.schemaVersion !== undefined && parsed.schemaVersion !== 1) {
          return { ok: false, error: "不支持的主题版本（仅支持 schemaVersion: 1）" };
        }
        const presetValid = !parsed.preset || THEME_PRESETS.some((p) => p.id === parsed.preset);
        if (!presetValid) {
          return { ok: false, error: `未知预设：${String(parsed.preset)}` };
        }
        runWithThemeTransition((prev) => ({ ...prev, ...parsed, schemaVersion: 1 }), undefined, true);
        return { ok: true };
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : "JSON 解析失败" };
      }
    },
    [runWithThemeTransition],
  );

  const toast = useCallback((msg: string) => {
    sonnerToast(msg);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      config,
      currentPreset,
      isDark: currentPreset.mode === "dark",
      gpuInfo,
      effectiveFxTier,
      update,
      toggleLightDark,
      reset,
      exportJson,
      importJson,
      studioOpen,
      setStudioOpen,
      paletteOpen,
      setPaletteOpen,
      toast,
    }),
    [
      config,
      currentPreset,
      gpuInfo,
      effectiveFxTier,
      update,
      toggleLightDark,
      reset,
      exportJson,
      importJson,
      studioOpen,
      paletteOpen,
      toast,
    ],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme 必须在 ThemeProvider 内使用");
  return ctx;
}
