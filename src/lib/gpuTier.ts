export type FxTier = "ultra" | "balanced" | "lite";
export type FxTierPreference = "auto" | FxTier;

export interface GpuInfo {
  tier: FxTier;
  renderer: string;
  vendor: string;
  webglVersion: 0 | 1 | 2;
  cores: number;
  memoryGb: number | null;
  reducedMotion: boolean;
  label: string;
  reason: string;
}

const SOFTWARE_RE = /swiftshader|llvmpipe|software|basic render driver|subzero|mesa offscreen|virtualbox|vmware/i;
const INTEGRATED_RE = /uhd\s+graphics|hd\s+graphics\s*[1-6]|iris\s+(xe|plus|graphics)|radeon\s*\(tm\)\s*graphics|vega\s*[3-8]\b/i;
const ULTRA_RE =
  /nvidia|geforce|\brtx\b|\bgtx\b|quadro|titan|radeon\s+rx|radeon\s+pro|\bamd\b.*(rx|vega\s*64|780m|760m|890m|880m)|apple\s+m[1-9]|apple\s+gpu|intel.*arc|adreno\s*[78]|immortalis|xclipse/i;

let cachedGpu: GpuInfo | null = null;

/**
 * 探测主机真实 GPU / 渲染能力，用于自适应分档特效：
 * - ultra：独显 / Apple Silicon / WebGL2 高性能主机 → WebGL2 FBM 极光着色器 + 全套光效
 * - balanced：常规核显 / WebGL1 主机 → 轻量化 Mesh 流动 + 低粒子 2D 连线
 * - lite：软件渲染 / 老旧核显 / 低核数 / 减弱动态 → 纯静态 CSS 星云（零 GPU/CPU 消耗）
 */
export function detectGpuInfo(): GpuInfo {
  if (cachedGpu) return cachedGpu;

  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;

  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { deviceMemory?: number }) : null;
  const cores = nav?.hardwareConcurrency ?? 4;
  const memoryGb = typeof nav?.deviceMemory === "number" ? nav.deviceMemory : null;

  let webglVersion: 0 | 1 | 2 = 0;
  let renderer = "未知显卡";
  let vendor = "";

  if (typeof document !== "undefined") {
    try {
      const canvas = document.createElement("canvas");
      let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
      const opts: WebGLContextAttributes = { failIfMajorPerformanceCaveat: false, powerPreference: "high-performance" };
      gl = canvas.getContext("webgl2", opts) as WebGL2RenderingContext | null;
      if (gl) {
        webglVersion = 2;
      } else {
        gl = (canvas.getContext("webgl", opts) || canvas.getContext("experimental-webgl", opts)) as WebGLRenderingContext | null;
        if (gl) webglVersion = 1;
      }
      if (gl) {
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        if (ext) {
          renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || renderer);
          vendor = String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) || "");
        } else {
          renderer = String(gl.getParameter(gl.RENDERER) || renderer);
        }
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    } catch {
      webglVersion = 0;
    }
  }

  let tier: FxTier = "balanced";
  let reason = "核显 / 常规硬件，启用均衡流光";

  if (reducedMotion) {
    tier = "lite";
    reason = "系统已开启减弱动态效果，自动切至静态";
  } else if (webglVersion === 0) {
    tier = "lite";
    reason = "未检测到 WebGL，自动降级为静态星云";
  } else if (SOFTWARE_RE.test(renderer)) {
    tier = "lite";
    reason = "检测到软件渲染器，自动关闭重特效";
  } else if (cores <= 2 || (memoryGb !== null && memoryGb <= 2)) {
    tier = "lite";
    reason = "CPU/内存较紧，自动进入省电档";
  } else if (webglVersion === 2 && ULTRA_RE.test(renderer) && !INTEGRATED_RE.test(renderer)) {
    tier = "ultra";
    reason = "检测到独显 / 高性能 WebGL2 GPU，已解锁全特效";
  } else if (INTEGRATED_RE.test(renderer)) {
    tier = "balanced";
    reason = "检测到核显，自动切至均衡档（可手动切换极致体验 WebGL2）";
  } else if (webglVersion === 2 && cores >= 8 && (memoryGb === null || memoryGb >= 8)) {
    tier = "ultra";
    reason = "支持 WebGL2 高性能渲染，已解锁全特效";
  } else if (webglVersion === 1) {
    tier = "balanced";
    reason = "仅支持 WebGL1，启用轻量流体光幕";
  }

  const labelMap: Record<FxTier, string> = {
    ultra: "极致 · WebGL 极光",
    balanced: "均衡 · 流体光幕",
    lite: "省电 · 静态星云",
  };

  cachedGpu = {
    tier,
    renderer: cleanRendererName(renderer),
    vendor,
    webglVersion,
    cores,
    memoryGb,
    reducedMotion,
    label: labelMap[tier],
    reason,
  };
  return cachedGpu;
}

function cleanRendererName(raw: string): string {
  const angleMatch = raw.match(/ANGLE\s*\((.+)\)\s*$/i);
  if (angleMatch) {
    const parts = angleMatch[1].split(",").map((s) => s.trim());
    const model = parts[1] ?? parts[0] ?? raw;
    return model
      .replace(/\s*\(0x[0-9a-f]+\)/gi, "")
      .replace(/\s+(Direct3D|OpenGL|Vulkan|Metal).*$/i, "")
      .replace(/\s+vs_\d+_\d+.*$/i, "")
      .trim()
      .slice(0, 48);
  }
  return raw.replace(/\s*\(0x[0-9a-f]+\)/gi, "").trim().slice(0, 48);
}

export function resolveEffectiveFxTier(pref: FxTierPreference, detected: GpuInfo): FxTier {
  return pref === "auto" ? detected.tier : pref;
}
