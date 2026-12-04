import React, { useEffect, useRef } from "react";

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform float uDark;
uniform vec2 uMouse;
uniform float uForce;
uniform vec4 uRing0;
uniform vec4 uRing1;
uniform vec4 uRing2;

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
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.04;
    a *= 0.5;
  }
  return v;
}

float ringTerm(vec4 r, vec2 uv, float asp, float now) {
  if (r.z <= 0.0) return 0.0;
  float age = (now - r.z) / 1900.0;
  if (age < 0.0 || age > 1.0) return 0.0;
  vec2 d = (uv - r.xy);
  d.x *= asp;
  float dist = length(d);
  float rad = age * r.w;
  float band = exp(-pow((dist - rad) * 26.0, 2.0));
  return band * (1.0 - age) * 0.45;
}

void main() {
  float asp = uRes.x / max(uRes.y, 1.0);
  vec2 px = vUv * uRes;
  vec2 uvS = vec2(vUv.x * asp, vUv.y + uScroll * 0.00018);

  // Archival paper tooth & felt fibers
  float tooth = (hash(px * 0.85) - 0.5) * mix(0.055, 0.036, uDark);
  float felt = (fbm(uvS * 11.0) - 0.5) * mix(0.035, 0.022, uDark);
  float crumple = (fbm(uvS * 2.8 + 4.2) - 0.5) * mix(0.018, 0.012, uDark);

  // Subtle folded sheet creases (quarter & half folds)
  float fy = abs(vUv.y - 0.37) - 0.002;
  float fx = abs(vUv.x - 0.58) - 0.002;
  float creaseY = smoothstep(0.008, 0.0, abs(fy + (noise(uvS * 6.0) - 0.5) * 0.004));
  float creaseX = smoothstep(0.006, 0.0, abs(fx + (noise(uvS * 5.0 + 3.0) - 0.5) * 0.004));
  float crease = (creaseY * 0.65 + creaseX * 0.45) * mix(0.032, 0.024, uDark);

  // Subtle pointer wake & click ripple
  vec2 md = (vUv - uMouse);
  md.x *= asp;
  float wake = exp(-dot(md, md) * 14.0) * uForce * 0.04;
  float rings = ringTerm(uRing0, vUv, asp, uTime)
              + ringTerm(uRing1, vUv, asp, uTime)
              + ringTerm(uRing2, vUv, asp, uTime);

  // Halftone dot micro-grid modulated by wake + rings
  vec2 cell = fract(px / 7.0) - 0.5;
  float dotMask = smoothstep(0.28, 0.05, length(cell));
  float ht = dotMask * (wake * 0.9 + rings * 0.55) * mix(0.35, 0.25, uDark);

  vec3 col = uPaper + tooth + felt + crumple;
  col = mix(col, uInk, crease + ht);
  col += (wake + rings * 0.06) * (uDark > 0.5 ? 1.0 : -0.4);

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function parseHexToRgb(hex, fallback) {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex || "").trim());
  if (!m) return fallback;
  const v = parseInt(m[1], 16);
  return [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

export default function PaperCanvas({ theme }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    mouse: { x: 0.5, y: 0.5 },
    target: { x: 0.5, y: 0.5 },
    force: 0,
    scroll: 0,
    rings: [],
    paper: [0.118, 0.118, 0.118],
    ink: [0.969, 0.969, 0.969],
    targetPaper: [0.118, 0.118, 0.118],
    targetInk: [0.969, 0.969, 0.969],
    dark: 1,
    targetDark: 1,
    reduced: false,
  });

  useEffect(() => {
    const s = stateRef.current;
    const isDark = theme !== "light";
    s.targetDark = isDark ? 1 : 0;
    s.targetPaper = isDark ? [30 / 255, 30 / 255, 30 / 255] : [214 / 255, 214 / 255, 213 / 255];
    s.targetInk = isDark ? [247 / 255, 247 / 255, 247 / 255] : [30 / 255, 30 / 255, 30 / 255];
    // Also read CSS vars once mounted
    requestAnimationFrame(() => {
      const cs = getComputedStyle(document.documentElement);
      s.targetPaper = parseHexToRgb(cs.getPropertyValue("--paper"), s.targetPaper);
      s.targetInk = parseHexToRgb(cs.getPropertyValue("--ink"), s.targetInk);
    });
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    document.documentElement.setAttribute("data-paper-gl", "");

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = {};
    ["uRes", "uTime", "uScroll", "uPaper", "uInk", "uDark", "uMouse", "uForce", "uRing0", "uRing1", "uRing2"].forEach(
      (name) => (u[name] = gl.getUniformLocation(prog, name))
    );

    const s = stateRef.current;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    s.reduced = mql.matches;
    const onReduce = (e) => {
      s.reduced = e.matches;
    };
    mql.addEventListener?.("change", onReduce);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(window.innerWidth * dpr));
      const h = Math.max(1, Math.round(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    resize();

    const onPointerMove = (e) => {
      if (s.reduced) return;
      s.target.x = e.clientX / Math.max(1, window.innerWidth);
      s.target.y = 1 - e.clientY / Math.max(1, window.innerHeight);
      s.force = Math.min(s.force + 0.08, 0.42);
    };

    const onPointerDown = (e) => {
      if (s.reduced || e.button !== 0) return;
      if (
        e.target?.closest?.(
          "a, button, input, select, textarea, label, [role='button'], [data-no-pulse]"
        )
      ) {
        return;
      }
      const x = e.clientX / Math.max(1, window.innerWidth);
      const y = 1 - e.clientY / Math.max(1, window.innerHeight);
      const asp = window.innerWidth / Math.max(1, window.innerHeight);
      const rMax = Math.hypot(Math.max(x, 1 - x) * asp, Math.max(y, 1 - y)) + 0.08;
      s.rings.push([x, y, performance.now(), rMax]);
      if (s.rings.length > 3) s.rings.shift();
    };

    const onScroll = () => {
      s.scroll = window.scrollY;
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true, capture: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    let raf = 0;
    const render = () => {
      const now = performance.now();
      s.mouse.x += (s.target.x - s.mouse.x) * 0.14;
      s.mouse.y += (s.target.y - s.mouse.y) * 0.14;
      s.force *= 0.94;
      s.dark += (s.targetDark - s.dark) * 0.14;
      for (let i = 0; i < 3; i++) {
        s.paper[i] += (s.targetPaper[i] - s.paper[i]) * 0.14;
        s.ink[i] += (s.targetInk[i] - s.ink[i]) * 0.14;
      }
      s.rings = s.rings.filter((r) => now - r[2] < 1950);

      gl.useProgram(prog);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uTime, now);
      gl.uniform1f(u.uScroll, s.scroll);
      gl.uniform3fv(u.uPaper, s.paper);
      gl.uniform3fv(u.uInk, s.ink);
      gl.uniform1f(u.uDark, s.dark);
      gl.uniform2f(u.uMouse, s.mouse.x, s.mouse.y);
      gl.uniform1f(u.uForce, s.force);

      const r0 = s.rings[0] || [0, 0, -1, 0];
      const r1 = s.rings[1] || [0, 0, -1, 0];
      const r2 = s.rings[2] || [0, 0, -1, 0];
      gl.uniform4fv(u.uRing0, r0);
      gl.uniform4fv(u.uRing1, r1);
      gl.uniform4fv(u.uRing2, r2);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      mql.removeEventListener?.("change", onReduce);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown, { capture: true });
      window.removeEventListener("scroll", onScroll);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, []);

  return <canvas ref={canvasRef} className="paper-gl" data-paper="" aria-hidden="true" />;
}
