import React, { useEffect, useRef } from "react";

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

// Ping-pong fluid trail simulation shader (advection + Laplacian decay + pointer wake + shockwave rings)
const SIM_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform sampler2D uPrev;
uniform vec2 uTexel;
uniform vec2 uSplat;
uniform vec2 uDir;
uniform float uForce;
uniform float uRadius;
uniform float uAspect;
uniform vec4 uRing0;
uniform vec4 uRing1;
uniform vec4 uRing2;
uniform float uTimeSec;

float ringDeposit(vec4 r, vec2 uv, float asp, float nowSec) {
  if (r.z <= 0.0) return 0.0;
  float age = (nowSec - r.z) / 1.85;
  if (age < 0.0 || age > 1.0) return 0.0;
  vec2 d = (uv - r.xy) * vec2(asp, 1.0);
  float dist = length(d);
  float rad = age * r.w;
  float band = (dist - rad) / 0.036;
  return exp(-band * band) * (1.0 - age) * 0.65;
}

void main() {
  vec2 uv = vUv - uDir * uTexel * 0.65;
  float c = texture(uPrev, uv).r;
  float n = texture(uPrev, uv + vec2(0.0, uTexel.y)).r;
  float s = texture(uPrev, uv - vec2(0.0, uTexel.y)).r;
  float e = texture(uPrev, uv + vec2(uTexel.x, 0.0)).r;
  float w = texture(uPrev, uv - vec2(uTexel.x, 0.0)).r;

  // Smooth diffusion + exponential tail fade
  float diffused = c * 0.72 + (n + s + e + w) * 0.07;
  float v = diffused * 0.952;

  // Pointer wake deposit
  if (uForce > 0.001) {
    vec2 d = (vUv - uSplat) * vec2(uAspect, 1.0);
    v += uForce * exp(-dot(d, d) / max(uRadius * uRadius, 0.0004));
  }

  // Click shockwaves deposit energy into the fluid field
  v += ringDeposit(uRing0, vUv, uAspect, uTimeSec);
  v += ringDeposit(uRing1, vUv, uAspect, uTimeSec);
  v += ringDeposit(uRing2, vUv, uAspect, uTimeSec);

  outColor = vec4(clamp(v, 0.0, 1.0), 0.0, 0.0, 1.0);
}`;

// Main background shader: Deep-space prismatic eclipse + optical diffraction starfield + Carter halftone & fold grain
const MAIN_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTimeSec;
uniform float uScroll;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform float uDark;
uniform vec2 uMouse;
uniform float uForce;
uniform sampler2D uTrail;
uniform vec2 uTrailTexel;
uniform vec4 uRing0;
uniform vec4 uRing1;
uniform vec4 uRing2;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 hash22(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

// Sharp domain-warped ridged filaments for crisp monochrome nebula & silk striations
float ridgeFbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  float prev = 1.0;
  for (int i = 0; i < 4; i++) {
    float n = 1.0 - abs(noise(p) * 2.0 - 1.0);
    n = n * n;
    v += n * a * prev;
    prev = clamp(n * 1.4, 0.2, 1.0);
    p = p * 2.12 + vec2(1.7, -1.3);
    a *= 0.48;
  }
  return v;
}

// Star layer with 4-point optical diffraction spikes revealed cleanly under wake & subtle resting glint
float starLayer(vec2 uv, float scale, float wakeMask, float timeSec) {
  vec2 gv = fract(uv * scale) - 0.5;
  vec2 id = floor(uv * scale);
  vec2 rnd = hash22(id);
  float threshold = mix(0.94, 0.68, clamp(wakeMask * 1.4, 0.0, 1.0));
  if (rnd.x < threshold) return 0.0;

  vec2 offs = (rnd - 0.5) * 0.68;
  vec2 d = gv - offs;
  float dist = length(d);

  // Sharp pinpoint core
  float twinkle = 0.8 + 0.2 * sin(timeSec * 1.6 + rnd.y * 40.0);
  float core = smoothstep(0.065, 0.0, dist) * twinkle;

  // 4-point prismatic optical spike (stronger when cursor wake activates it)
  float sp1 = exp(-abs(d.x) * 48.0) * exp(-abs(d.y) * 5.2);
  float sp2 = exp(-abs(d.y) * 48.0) * exp(-abs(d.x) * 5.2);
  float rotSp1 = exp(-abs(d.x * 0.707 - d.y * 0.707) * 54.0) * exp(-abs(d.x * 0.707 + d.y * 0.707) * 6.0);
  float spikes = (sp1 + sp2 + rotSp1 * 0.55) * (0.14 + 0.95 * wakeMask);

  return (core * 0.75 + spikes) * (0.45 + 0.55 * rnd.y);
}

// Prismatic spectrum helper inspired by optical lens flare diffraction
vec3 prismColor(float phase) {
  vec3 c0 = vec3(0.56, 0.78, 1.00); // cosmic ice blue
  vec3 c1 = vec3(0.84, 0.72, 1.00); // soft ultraviolet
  vec3 c2 = vec3(0.99, 0.72, 0.55); // solar amber-peach
  float t = fract(phase);
  if (t < 0.333) return mix(c0, c1, t * 3.0);
  if (t < 0.666) return mix(c1, c2, (t - 0.333) * 3.0);
  return mix(c2, c0, (t - 0.666) * 3.0);
}

float ringWave(vec4 r, vec2 uv, float asp, float nowSec) {
  if (r.z <= 0.0) return 0.0;
  float age = (nowSec - r.z) / 1.85;
  if (age < 0.0 || age > 1.0) return 0.0;
  vec2 d = (uv - r.xy) * vec2(asp, 1.0);
  float dist = length(d);
  float rad = age * r.w;
  return exp(-pow((dist - rad) * 30.0, 2.0)) * (1.0 - age);
}

void main() {
  float asp = uRes.x / max(uRes.y, 1.0);
  vec2 px = vUv * uRes;
  vec2 centered = (vUv - 0.5) * vec2(asp, 1.0);
  vec2 parallax = (uMouse - 0.5) * vec2(asp, 1.0) * 0.035;
  vec2 spaceUv = centered + parallax + vec2(0.0, uScroll * 0.00012);

  // Sample smoothed cursor fluid trail + spatial gradient for clean prismatic refraction
  float trail = texture(uTrail, vUv).r;
  float txR = texture(uTrail, vUv + vec2(uTrailTexel.x, 0.0)).r;
  float txL = texture(uTrail, vUv - vec2(uTrailTexel.x, 0.0)).r;
  float tyU = texture(uTrail, vUv + vec2(0.0, uTrailTexel.y)).r;
  float tyD = texture(uTrail, vUv - vec2(0.0, uTrailTexel.y)).r;
  vec2 gradT = vec2(txR - txL, tyU - tyD) * 4.5;

  // Live soft cursor halo (clean optical glow right around pointer)
  vec2 md = (vUv - uMouse) * vec2(asp, 1.0);
  float hoverAura = exp(-dot(md, md) * 18.0) * (0.18 + uForce * 1.45);
  float rings = ringWave(uRing0, vUv, asp, uTimeSec)
              + ringWave(uRing1, vUv, asp, uTimeSec)
              + ringWave(uRing2, vUv, asp, uTimeSec);
  float wakeEnergy = clamp(trail + hoverAura * 0.55 + rings * 0.65, 0.0, 1.0);

  // Architectural paper tooth & micro-fold seams preserved gently across both themes
  float tooth = (hash(px * 0.9) - 0.5) * mix(0.045, 0.024, uDark);
  float felt = (fbm(spaceUv * 5.0) - 0.5) * mix(0.028, 0.015, uDark);
  float fy = abs(vUv.y - 0.37) - 0.0018;
  float fx = abs(vUv.x - 0.58) - 0.0018;
  float crease = (smoothstep(0.006, 0.0, abs(fy)) * 0.5 + smoothstep(0.005, 0.0, abs(fx)) * 0.35) * mix(0.026, 0.014, uDark);

  // ── 1. CLEAN SCULPTED MONOCHROME BLACK HOLE + COSMIC FILAMENT TEXTURE ──
  // Deep cosmic charcoal void with ultra-fine grain (clean backdrop, never muddy)
  float vignette = smoothstep(1.36, 0.14, length(centered));
  float cosmosGrain = (hash(px * 1.15) - 0.5) * 0.016;
  vec3 voidCol = mix(vec3(0.018, 0.019, 0.024), uPaper * 0.62, vignette * 0.48) + cosmosGrain;

  // Compact Black Hole Singularity in upper-right void
  vec2 bhCenter = vec2(asp * 0.27, 0.24) - parallax * 0.55;
  vec2 bhDelta = spaceUv - bhCenter;
  float bhRadius = 0.096;
  float bhR = length(bhDelta);
  float bhAng = atan(bhDelta.y, bhDelta.x);

  // Tilted accretion & diagonal dust-blade frame (~19 deg tilt like top-left to bottom-right)
  float cT = 0.945;
  float sT = 0.326;
  vec2 bUv = vec2(cT * bhDelta.x + sT * bhDelta.y, -sT * bhDelta.x + cT * bhDelta.y);

  // Tight black event horizon + razor-sharp photon rings with fine lensing ribs
  float horizonMask = smoothstep(bhRadius + 0.004, bhRadius - 0.005, bhR);
  float ringDist = bhR - bhRadius;
  float rightBias = mix(0.45, 1.15, smoothstep(-0.07, 0.09, bUv.x));
  float razorRing = exp(-pow(ringDist * 135.0, 2.0)) * 0.95
                  + exp(-pow((ringDist - 0.014) * 78.0, 2.0)) * 0.42
                  + exp(-pow((ringDist - 0.032) * 42.0, 2.0)) * 0.22;
  float fineRibs = pow(max(0.0, 0.5 + 0.5 * cos(ringDist * 260.0 + sin(bhAng * 3.0) * 0.4)), 4.0)
                 * exp(-max(0.0, ringDist) * 26.0) * smoothstep(-0.002, 0.008, ringDist);
  float photonShell = (razorRing + fineRibs * 0.45) * rightBias;

  // Crisp domain-warped wispy monochrome nebula surrounding the singularity
  vec2 nebWarp = vec2(
    fbm(bhDelta * 6.5 + vec2(uTimeSec * 0.012, 0.0)),
    fbm(bhDelta * 6.5 + vec2(4.2, -uTimeSec * 0.010))
  ) * 0.14;
  float wisp = ridgeFbm((bhDelta + nebWarp) * 8.5);
  float haloShell = exp(-pow((bhR - (bhRadius + 0.095)) * 7.2, 2.0)) * smoothstep(0.04, 0.26, abs(bUv.x) + 0.06);
  float nebula = pow(wisp, 1.35) * (haloShell * 0.72 + exp(-bhR * 3.4) * 0.18) * (1.0 - horizonMask);

  // Diagonal slanted accretion ribbon & dark foreground dust lane cutting across left rim
  float bladeCenter = -0.028 + 0.018 * (bUv.y * bUv.y * 2.2) + sin(bUv.y * 9.0 + uTimeSec * 0.02) * 0.004;
  float bladeX = bUv.x - bladeCenter;
  float bladeLen = exp(-pow(bUv.y / 0.56, 2.0));
  float silkTex = ridgeFbm(vec2(bladeX * 44.0 + nebWarp.x * 2.5, bUv.y * 5.2 - uTimeSec * 0.03));
  float silkStripes = pow(max(0.0, 0.5 + 0.5 * cos(bladeX * 210.0 + silkTex * 4.5)), 2.5);
  float ribbonBody = exp(-pow(bladeX / 0.052, 2.0)) * bladeLen * (0.35 + 0.65 * silkTex * (0.55 + 0.45 * silkStripes));

  // Foreground dark dust core inside the blade that cleanly carves the left limb of the photon ring
  float dustCore = exp(-pow((bladeX + 0.005) / 0.019, 2.0)) * bladeLen * smoothstep(0.45, 0.06, bhR);
  float edgeSheen = exp(-pow((abs(bladeX) - 0.022) / 0.018, 2.0)) * bladeLen * (0.5 + 0.5 * silkTex);

  // Tiny orbital satellite sphere below singularity with silver crescent rim
  vec2 satPos = bhCenter + vec2(0.032, -0.22) - parallax * 0.25;
  vec2 satD = spaceUv - satPos;
  float satDist = length(satD);
  float satBody = smoothstep(0.0085, 0.0065, satDist);
  float satCrescent = smoothstep(0.009, 0.0068, satDist) * smoothstep(-0.002, 0.007, dot(normalize(satD + 1e-5), normalize(bhCenter - satPos)));

  // Compose clean, restrained silver-monochrome black hole onto deep charcoal space
  float wakeLift = 1.0 + wakeEnergy * 0.32;
  float occludedRing = photonShell * (1.0 - horizonMask * 0.94) * (1.0 - dustCore * 0.88);
  voidCol = mix(voidCol, vec3(0.006, 0.007, 0.009), clamp(horizonMask * 0.98 + dustCore * 0.82, 0.0, 1.0));
  float lum = (occludedRing * 0.46 + nebula * 0.34 + ribbonBody * 0.32 + edgeSheen * 0.22) * wakeLift;
  vec3 monoSilver = mix(vec3(0.76, 0.79, 0.85), vec3(0.96, 0.97, 1.0), clamp(occludedRing * 0.9, 0.0, 1.0));
  voidCol += monoSilver * lum;
  voidCol += vec3(1.0) * (occludedRing * 0.14);
  voidCol = mix(voidCol, vec3(0.012, 0.013, 0.017), satBody);
  voidCol += vec3(0.88, 0.90, 0.96) * satCrescent * 0.48;

  // Fine pinpoint starfield + restrained diffraction spikes revealed gently under cursor aura (masked out of event horizon)
  float s0 = starLayer(spaceUv + gradT * 0.006, 10.5, wakeEnergy * 0.85, uTimeSec);
  float s1 = starLayer(spaceUv * 1.45 - vec2(uTimeSec * 0.0015, 0.0), 18.0, wakeEnergy * 0.75, uTimeSec * 0.8);
  vec3 prism = prismColor(atan(md.y, md.x) / 6.28318 + length(gradT) * 0.28 + uTimeSec * 0.03);
  vec3 starCol = mix(vec3(0.90, 0.92, 0.98), prism, clamp(wakeEnergy * 0.85, 0.0, 0.65));
  voidCol += starCol * (s0 * 0.24 + s1 * 0.14) * (1.0 - horizonMask * 0.98);

  // Clean, subtle optical cursor wake & 45° micro-halftone resolution (restrained, not loud)
  mat2 R45 = mat2(0.7071, 0.7071, -0.7071, 0.7071);
  vec2 hp = (R45 * px) / 7.5;
  float htDot = smoothstep(0.30, 0.06, length(fract(hp) - 0.5));
  float wakeRim = smoothstep(0.03, 0.45, trail) * (1.0 - smoothstep(0.45, 0.95, trail));
  vec3 auraGlow = prism * (trail * 0.075 + hoverAura * 0.095 + wakeRim * 0.08 + rings * 0.13);
  voidCol += auraGlow;
  voidCol += prism * htDot * (trail * 0.065 + rings * 0.09);

  // Subtle optical flare rays around cursor
  float rayAng = atan(md.y, md.x);
  float flare = pow(abs(cos(rayAng * 2.0 + uTimeSec * 0.22)), 20.0) * exp(-length(md) * 8.0) * (0.025 + uForce * 0.24);
  voidCol += prism * flare;

  // ── 2. LIGHT ARCHIVAL PAPER MODE ──
  vec3 lightCol = uPaper + tooth + felt;
  lightCol = mix(lightCol, uInk, crease + htDot * (trail * 0.14 + rings * 0.18));
  lightCol += prism * (trail * 0.04 + rings * 0.06);

  vec3 col = mix(lightCol, voidCol + tooth * 0.65 - crease * 0.35, uDark);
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
    prevMouse: { x: 0.5, y: 0.5 },
    dir: { x: 0, y: 0 },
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
    s.targetPaper = isDark ? [24 / 255, 25 / 255, 30 / 255] : [214 / 255, 214 / 255, 213 / 255];
    s.targetInk = isDark ? [247 / 255, 247 / 255, 247 / 255] : [30 / 255, 30 / 255, 30 / 255];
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
      powerPreference: "high-performance",
    });
    if (!gl) return;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
      return sh;
    };

    const link = (fragSrc) => {
      const vs = compile(gl.VERTEX_SHADER, VERT);
      const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
      if (!vs || !fs) return null;
      const p = gl.createProgram();
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      return p;
    };

    const mainProg = link(MAIN_FRAG);
    const simProg = link(SIM_FRAG);
    if (!mainProg || !simProg) return;

    document.documentElement.setAttribute("data-paper-gl", "");

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const setupVao = (prog) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      const loc = gl.getAttribLocation(prog, "aPos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      return vao;
    };
    const mainVao = setupVao(mainProg);
    const simVao = setupVao(simProg);

    const uMain = {};
    [
      "uRes",
      "uTimeSec",
      "uScroll",
      "uPaper",
      "uInk",
      "uDark",
      "uMouse",
      "uForce",
      "uTrail",
      "uTrailTexel",
      "uRing0",
      "uRing1",
      "uRing2",
    ].forEach((n) => (uMain[n] = gl.getUniformLocation(mainProg, n)));

    const uSim = {};
    [
      "uPrev",
      "uTexel",
      "uSplat",
      "uDir",
      "uForce",
      "uRadius",
      "uAspect",
      "uRing0",
      "uRing1",
      "uRing2",
      "uTimeSec",
    ].forEach((n) => (uSim[n] = gl.getUniformLocation(simProg, n)));

    let trailTex = [null, null];
    let trailFbo = [null, null];
    let trailW = 240;
    let trailH = 150;
    let trailIdx = 0;

    const allocTrail = () => {
      trailW = Math.max(64, Math.ceil(window.innerWidth / 6));
      trailH = Math.max(64, Math.ceil(window.innerHeight / 6));
      for (let i = 0; i < 2; i++) {
        if (trailTex[i]) gl.deleteTexture(trailTex[i]);
        if (trailFbo[i]) gl.deleteFramebuffer(trailFbo[i]);

        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, trailW, trailH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        trailTex[i] = tex;
        trailFbo[i] = fbo;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(window.innerWidth * dpr));
      const h = Math.max(1, Math.round(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        allocTrail();
      }
    };
    resize();

    const s = stateRef.current;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    s.reduced = mql.matches;
    const onReduce = (e) => {
      s.reduced = e.matches;
    };
    mql.addEventListener?.("change", onReduce);

    const onPointerMove = (e) => {
      if (s.reduced) return;
      const nx = e.clientX / Math.max(1, window.innerWidth);
      const ny = 1 - e.clientY / Math.max(1, window.innerHeight);
      const dx = nx - s.target.x;
      const dy = ny - s.target.y;
      const speed = Math.hypot(dx, dy);
      if (speed > 0.0005) {
        s.dir.x = s.dir.x * 0.65 + (dx / speed) * 0.35;
        s.dir.y = s.dir.y * 0.65 + (dy / speed) * 0.35;
      }
      s.target.x = nx;
      s.target.y = ny;
      s.force = Math.min(s.force + Math.min(0.24, 0.04 + speed * 4.5), 0.55);
    };

    const onPointerDown = (e) => {
      if (s.reduced || e.button !== 0) return;
      if (
        e.target?.closest?.(
          "a, button, input, select, textarea, label, summary, [role='button'], [data-no-pulse]"
        )
      ) {
        return;
      }
      const x = e.clientX / Math.max(1, window.innerWidth);
      const y = 1 - e.clientY / Math.max(1, window.innerHeight);
      const asp = window.innerWidth / Math.max(1, window.innerHeight);
      const rMax = Math.hypot(Math.max(x, 1 - x) * asp, Math.max(y, 1 - y)) + 0.08;
      s.rings.push([x, y, performance.now() / 1000, rMax]);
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
      const nowSec = performance.now() / 1000;
      const asp = window.innerWidth / Math.max(1, window.innerHeight);

      s.mouse.x += (s.target.x - s.mouse.x) * 0.16;
      s.mouse.y += (s.target.y - s.mouse.y) * 0.16;
      s.force *= 0.88;
      s.dark += (s.targetDark - s.dark) * 0.14;
      for (let i = 0; i < 3; i++) {
        s.paper[i] += (s.targetPaper[i] - s.paper[i]) * 0.14;
        s.ink[i] += (s.targetInk[i] - s.ink[i]) * 0.14;
      }
      s.rings = s.rings.filter((r) => nowSec - r[2] < 1.9);

      const r0 = s.rings[0] || [0, 0, -1, 0];
      const r1 = s.rings[1] || [0, 0, -1, 0];
      const r2 = s.rings[2] || [0, 0, -1, 0];

      // Step 1: Ping-pong fluid trail FBO pass
      const srcIdx = trailIdx;
      const dstIdx = 1 - trailIdx;
      gl.bindFramebuffer(gl.FRAMEBUFFER, trailFbo[dstIdx]);
      gl.viewport(0, 0, trailW, trailH);
      gl.useProgram(simProg);
      gl.bindVertexArray(simVao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, trailTex[srcIdx]);
      gl.uniform1i(uSim.uPrev, 0);
      gl.uniform2f(uSim.uTexel, 1 / trailW, 1 / trailH);
      gl.uniform2f(uSim.uSplat, s.mouse.x, s.mouse.y);
      gl.uniform2f(uSim.uDir, s.dir.x, s.dir.y);
      gl.uniform1f(uSim.uForce, s.reduced ? 0 : s.force);
      gl.uniform1f(uSim.uRadius, 0.068);
      gl.uniform1f(uSim.uAspect, asp);
      gl.uniform1f(uSim.uTimeSec, nowSec);
      gl.uniform4fv(uSim.uRing0, r0);
      gl.uniform4fv(uSim.uRing1, r1);
      gl.uniform4fv(uSim.uRing2, r2);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      trailIdx = dstIdx;

      // Step 2: Main composite pass to screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(mainProg);
      gl.bindVertexArray(mainVao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, trailTex[dstIdx]);
      gl.uniform1i(uMain.uTrail, 0);
      gl.uniform2f(uMain.uTrailTexel, 1 / trailW, 1 / trailH);
      gl.uniform2f(uMain.uRes, canvas.width, canvas.height);
      gl.uniform1f(uMain.uTimeSec, s.reduced ? 0 : nowSec);
      gl.uniform1f(uMain.uScroll, s.scroll);
      gl.uniform3fv(uMain.uPaper, s.paper);
      gl.uniform3fv(uMain.uInk, s.ink);
      gl.uniform1f(uMain.uDark, s.dark);
      gl.uniform2f(uMain.uMouse, s.mouse.x, s.mouse.y);
      gl.uniform1f(uMain.uForce, s.reduced ? 0 : s.force);
      gl.uniform4fv(uMain.uRing0, r0);
      gl.uniform4fv(uMain.uRing1, r1);
      gl.uniform4fv(uMain.uRing2, r2);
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
      for (let i = 0; i < 2; i++) {
        if (trailTex[i]) gl.deleteTexture(trailTex[i]);
        if (trailFbo[i]) gl.deleteFramebuffer(trailFbo[i]);
      }
      gl.deleteVertexArray(mainVao);
      gl.deleteVertexArray(simVao);
      gl.deleteBuffer(buf);
      gl.deleteProgram(mainProg);
      gl.deleteProgram(simProg);
    };
  }, []);

  return <canvas ref={canvasRef} className="paper-gl" data-paper="" aria-hidden="true" />;
}
