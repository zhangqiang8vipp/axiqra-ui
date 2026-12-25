import { useEffect, useRef } from "react";
import { useTheme } from "@/lib/theme";

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

/**
 * 体积域扭曲 FBM 极光等离子体着色器（纯 GPU 零依赖）：
 * 仅在独显 / Apple Silicon / WebGL2 Ultra 档位下启用，鼠标带动引力波纹与色散流光。
 */
const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += amp * noise(p);
    p = rot * p * 2.04;
    amp *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
  vec2 m = (u_mouse - 0.5) * vec2(u_res.x / min(u_res.x, u_res.y), u_res.y / min(u_res.x, u_res.y));
  float md = length(uv - m);

  // 鼠标引力波纹（极柔阻尼）
  vec2 pull = normalize(uv - m + 0.0001) * exp(-md * 2.8) * 0.14;
  vec2 p = uv + pull;

  float t = u_time * 0.16;
  vec2 q = vec2(fbm(p * 1.15 + vec2(0.0, t)), fbm(p * 1.15 + vec2(5.2, -t * 0.8)));
  vec2 r = vec2(
    fbm(p * 1.4 + 2.2 * q + vec2(1.7, 9.2) + t * 0.7),
    fbm(p * 1.4 + 2.2 * q + vec2(8.3, 2.8) - t * 0.6)
  );
  float f = fbm(p * 1.1 + r * 1.6);

  // 深空黑曜底色
  vec3 base = vec3(0.012, 0.018, 0.048);

  // 极光色带：电光青 / 量子紫 / 霓虹粉 / 翡翠薄荷
  vec3 cyan = vec3(0.22, 0.74, 0.97);
  vec3 violet = vec3(0.66, 0.33, 0.97);
  vec3 rose = vec3(0.95, 0.25, 0.44);
  vec3 mint = vec3(0.18, 0.83, 0.75);

  float ribbon1 = smoothstep(0.32, 0.88, f);
  float ribbon2 = smoothstep(0.25, 0.85, q.x * 0.7 + r.y * 0.55);
  float wave = smoothstep(0.0, 1.0, 0.5 + 0.5 * sin(p.x * 2.1 + r.x * 3.8 + t * 1.8));

  vec3 col = base;
  col += mix(cyan, violet, wave) * ribbon1 * 0.34;
  col += mix(mint, rose, smoothstep(0.2, 0.85, r.y)) * ribbon2 * 0.20;

  // 鼠标附近量子聚光微晕
  float glow = exp(-md * 3.6);
  col += mix(cyan, violet, 0.5 + 0.5 * sin(u_time * 0.7)) * glow * 0.24;

  // 细腻星屑闪烁
  vec2 starUv = v_uv * vec2(120.0, 68.0);
  vec2 cell = floor(starUv);
  float sh = hash(cell);
  if (sh > 0.992) {
    vec2 sp = fract(starUv) - 0.5;
    float d = length(sp);
    float tw = 0.5 + 0.5 * sin(u_time * 2.6 + sh * 40.0);
    col += vec3(0.85, 0.92, 1.0) * smoothstep(0.16, 0.0, d) * tw * 0.65;
  }

  // 轻柔暗角保障前景文字 100% 锐利可读
  float vig = smoothstep(1.35, 0.25, length(uv * vec2(0.82, 0.96)));
  col = mix(base * 0.9, col, 0.55 + 0.45 * vig);

  // 极轻微抖动防色带
  col += (hash(gl_FragCoord.xy + u_time) - 0.5) * 0.008;
  fragColor = vec4(col, 1.0);
}`;

function WebGlAuroraCanvas({ speed }: { speed: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "u_res");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uMouse = gl.getUniformLocation(prog, "u_mouse");

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      // 略降内部分辨率换取极高帧率，肉眼仍如丝般柔润
      const w = Math.max(320, Math.floor(window.innerWidth * dpr * 0.72));
      const h = Math.max(200, Math.floor(window.innerHeight * dpr * 0.72));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };
    resize();

    let mx = 0.5;
    let my = 0.5;
    let tx = 0.5;
    let ty = 0.5;

    const onMove = (e: PointerEvent) => {
      tx = e.clientX / Math.max(1, window.innerWidth);
      ty = 1 - e.clientY / Math.max(1, window.innerHeight);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", resize, { passive: true });

    let raf = 0;
    const t0 = performance.now();
    const render = (now: number) => {
      raf = window.requestAnimationFrame(render);
      if (document.hidden) return;
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;
      gl.useProgram(prog);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, ((now - t0) / 1000) * Math.max(0.3, speed));
      gl.uniform2f(uMouse, mx, my);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    raf = window.requestAnimationFrame(render);

    const onLost = (e: Event) => {
      e.preventDefault();
      window.cancelAnimationFrame(raf);
    };
    canvas.addEventListener("webglcontextlost", onLost);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [speed]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}

/** 均衡档（核显 / 常规笔记本）：轻量 2D 星轨连线 + 零重滤镜 CSS 极光漂移 */
function BalancedConstellationCanvas({ speed }: { speed: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const N = 34;
    const pts = Array.from({ length: N }, (_, i) => ({
      x: ((i * 197) % 1000) / 1000 * canvas.width,
      y: ((i * 313) % 1000) / 1000 * canvas.height,
      vx: (((i * 29) % 11) - 5) * 0.08,
      vy: (((i * 47) % 11) - 5) * 0.08,
      hue: i % 2 === 0 ? "56, 189, 248" : "168, 85, 247",
    }));

    let mx = -999;
    let my = -999;
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", resize, { passive: true });

    let raf = 0;
    const tick = () => {
      raf = window.requestAnimationFrame(tick);
      if (document.hidden) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const s = Math.max(0.3, speed);
      for (let i = 0; i < N; i++) {
        const a = pts[i];
        a.x += a.vx * s;
        a.y += a.vy * s;
        if (a.x < 0 || a.x > canvas.width) a.vx *= -1;
        if (a.y < 0 || a.y > canvas.height) a.vy *= -1;

        ctx.fillStyle = `rgba(${a.hue}, 0.55)`;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 1.8, 0, Math.PI * 2);
        ctx.fill();

        const dm = Math.hypot(a.x - mx, a.y - my);
        if (dm < 170) {
          ctx.strokeStyle = `rgba(${a.hue}, ${0.28 * (1 - dm / 170)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(mx, my);
          ctx.stroke();
        }
        for (let j = i + 1; j < N; j++) {
          const b = pts[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 135) {
            ctx.strokeStyle = `rgba(129, 140, 248, ${0.14 * (1 - d / 135)})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
    };
    raf = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
    };
  }, [speed]);

  return (
    <>
      <div className="ax-quantum-mesh" aria-hidden="true" />
      <canvas
        ref={ref}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />
    </>
  );
}

/**
 * 极光量子主题自适应 GPU 背景层：
 * - 仅在 preset === "aurora-quantum" 时挂载，零污染其他办公主题
 * - ultra → WebGL2 域扭曲极光着色器 + 星屑 + 鼠标波纹
 * - balanced → CSS 轻漂移星云 + 34 节点 2D 连线
 * - lite → 纯静态 CSS 星云（0% 持续 GPU 消耗）
 */
export function QuantumBackdrop() {
  const { config, effectiveFxTier } = useTheme();
  if (config.preset !== "aurora-quantum") return null;

  if (effectiveFxTier === "ultra") {
    return <WebGlAuroraCanvas speed={config.motionSpeed} />;
  }
  if (effectiveFxTier === "balanced") {
    return <BalancedConstellationCanvas speed={config.motionSpeed} />;
  }
  return <div className="ax-quantum-static" aria-hidden="true" />;
}
