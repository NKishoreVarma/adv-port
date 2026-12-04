import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import gsap from "gsap";
import { BrandLogo } from "./Primitives";
import { veilBus } from "../utils/veilBus";

const ODO_PROFILES = {
  climb: {
    cells: [0, 5, 9, 17, 27, 39, 52, 64, 78, 89, 100],
    rests: [0, 2, 4, 6, 8, 10],
  },
};

const waitForImagesAndFonts = async () => {
  const jobs = [
    Promise.race([document.fonts?.ready || Promise.resolve(), new Promise((r) => setTimeout(r, 1400))]),
    document.readyState === "complete"
      ? Promise.resolve()
      : new Promise((r) => {
          window.addEventListener("load", r, { once: true });
          setTimeout(r, 1500);
        }),
  ];
  document.querySelectorAll("main img").forEach((img) => {
    if (img.getBoundingClientRect().top < window.innerHeight * 1.5 && typeof img.decode === "function") {
      jobs.push(Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1200))]));
    }
  });
  await Promise.allSettled(jobs);
};

const CLIP_COVERED = "inset(0% 0% 0% 0%)";
const CLIP_BOTTOM_EDGE = "inset(100% 0% 0% 0%)";
const CLIP_TOP_OFF = "inset(0% 0% 100% 0%)";

const COVER_DUR = 0.62;
const REVEAL_NAV_DUR = 0.88;
const REVEAL_BOOT_DUR = 1.05;
const BOOT_WATCHDOG_MS = 3800;
const NAV_WATCHDOG_MS = 2400;

const VERT_SRC = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  float x = float((gl_VertexID & 1) << 2) - 1.0;
  float y = float((gl_VertexID & 2) << 1) - 1.0;
  vUv = vec2(x, y) * 0.5 + 0.5;
  gl_Position = vec4(x, y, 0.0, 1.0);
}`;

// Procedural paper-fiber + 45° halftone dot screen + torn deckle seam along uTop / uBot
const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTop;
uniform float uBot;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uHi;
uniform float uStrength;
uniform float uTime;
uniform vec4 uTune; // sheetStep, shadow, lightTear, deckle
uniform float uPitch;
uniform float uFuse;
uniform sampler2D uFiber;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 3; i++) {
    s += a * vnoise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return s;
}

void main() {
  float vh = max(uRes.y, 1.0);
  float aU = (gl_FragCoord.x - uRes.x * 0.5) / vh + 0.5;
  float y = vh - gl_FragCoord.y;
  float inSheet = min(y - uTop, uBot - y);

  if (inSheet < 0.0) {
    // Torn deckle fiber strip peeking just beyond clip boundary
    float dist = -inSheet;
    float tearN = fbm(vec2(aU * 48.0, dist * 0.12 + uTime * 0.25));
    float alpha = smoothstep(8.0, 0.0, dist) * (0.45 + 0.55 * tearN) * (1.0 - uFuse);
    vec3 tearCol = mix(uPaper, uHi, uTune.z);
    outColor = vec4(tearCol * alpha, alpha);
    return;
  }

  vec2 sp = vec2(aU, y / vh);
  vec3 fibTex = texture(uFiber, sp * 3.5).rgb;
  float fib = (fibTex.r - 0.5) * 0.045;

  float d = fib;
  d += (vnoise(sp * 820.0) - 0.5) * 0.028;
  d += (hash(gl_FragCoord.xy * 1.013) - 0.5) * 0.012;
  float H = fbm(sp * 4.6);
  vec2 g = vec2(dFdx(H), dFdy(H)) * vh;
  float tonal = dot(normalize(vec2(0.6, 0.8)), g) * 0.0018;

  // 45° print halftone screen matching PaperCanvas language
  float tone = clamp(0.5 + tonal * 9.0, 0.0, 1.0);
  vec2 hp = mat2(0.7071, 0.7071, -0.7071, 0.7071) * gl_FragCoord.xy / max(uPitch, 2.0);
  float cellD = length(fract(hp) - 0.5);
  float dotR = mix(0.08, 0.62, tone);
  float ht = smoothstep(dotR + 0.16, dotR - 0.16, cellD);
  float ampH = (0.24 + 0.76 * smoothstep(0.0, 0.14, abs(tone - 0.5))) * 0.56;
  d += mix(tonal, (ht - 0.5) * 0.14, ampH);

  vec3 sheet = mix(uPaper, uInk, uTune.x * (1.0 - uFuse));
  vec3 col = mix(sheet, uInk, clamp(max(d, 0.0) * uStrength, 0.0, 0.28));
  col = mix(col, uHi, clamp(max(-d, 0.0) * uStrength, 0.0, 0.22));
  // Subtle deckle crease shadow along horizontal cut edges
  col = mix(col, uInk, (1.0 - smoothstep(0.0, 3.0, inSheet)) * uTune.w * (1.0 - uFuse));
  col += (hash(gl_FragCoord.xy * 1.7) - 0.5) / 255.0;
  outColor = vec4(col, 1.0);
}`;

function parseCssColor(raw, fallback) {
  if (!raw || typeof document === "undefined") return fallback;
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return fallback;
  ctx.fillStyle = "#000000";
  ctx.fillStyle = raw.trim();
  const hex = ctx.fillStyle;
  if (hex.startsWith("#") && hex.length === 7) {
    return [
      parseInt(hex.slice(1, 3), 16) / 255,
      parseInt(hex.slice(3, 5), 16) / 255,
      parseInt(hex.slice(5, 7), 16) / 255,
    ];
  }
  const m = hex.match(/\d+/g);
  if (m && m.length >= 3) {
    return [Number(m[0]) / 255, Number(m[1]) / 255, Number(m[2]) / 255];
  }
  return fallback;
}

function buildFiberTextureCanvas(size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 160; i++) {
    const shade = (225 + Math.random() * 24 - 12) | 0;
    ctx.fillStyle = `rgba(${shade},${shade - 4},${shade - 10},0.10)`;
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * size,
      Math.random() * size,
      6 + Math.random() * 28,
      3 + Math.random() * 10,
      (Math.random() - 0.5) * 0.5,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 3 + Math.random() * 22;
    const shade = (198 + Math.random() * 52) | 0;
    ctx.strokeStyle = `rgba(${shade},${shade - 5},${shade - 12},${0.1 + Math.random() * 0.2})`;
    ctx.lineWidth = Math.random() < 0.85 ? 1 : 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (Math.random() - 0.5) * 3);
    ctx.stroke();
  }
  return c;
}

export default function VeilCurtain({ routeKey }) {
  const location = useLocation();
  const rrNavigate = useNavigate();

  const panelRef = useRef(null);
  const paperCanvasRef = useRef(null);
  const bootRef = useRef(null);
  const travelRef = useRef(null);
  const wordRef = useRef(null);
  const stripRef = useRef(null);
  const dimRef = useRef(null);

  const glStateRef = useRef({
    gl: null,
    u: {},
    paper: [0.06, 0.06, 0.06],
    ink: [0.95, 0.94, 0.91],
    fuse: 0,
    t0: 0,
  });

  const navMachineRef = useRef({
    tl: null,
    watchdog: 0,
    holdTimer: 0,
    seq: 0,
    pendingPath: null,
    waitingForRouteSwap: false,
    navOrigin: null,
  });

  const [showBootCounter, setShowBootCounter] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("boot") === "1") return true;
      return !sessionStorage.getItem("kv:veil:seen");
    } catch {
      return false;
    }
  });

  const initialBootRef = useRef(showBootCounter);

  // Sync WebGL2 VeilPaper renderer cleanly with CSS panel clip-path
  const renderVeilGL = useCallback(() => {
    const panel = panelRef.current;
    const canvas = paperCanvasRef.current;
    const st = glStateRef.current;
    if (!panel || !canvas || !st.gl || panel.style.visibility === "hidden") return;

    const { gl, u } = st;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(window.innerWidth * dpr));
    const h = Math.max(1, Math.round(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }

    const matches = (panel.style.clipPath || "").match(/([\d.]+)%/g)?.map(parseFloat) || [];
    const topPct = matches[0] ?? 0;
    const botPct = matches.length >= 3 ? matches[2] : topPct;

    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const hi = st.paper.map((c, idx) => Math.min(1, Math.max(0, c + (c - st.ink[idx]) * 0.48)));

    gl.uniform2f(u.uRes, w, h);
    gl.uniform1f(u.uTop, (topPct / 100) * h);
    gl.uniform1f(u.uBot, h - (botPct / 100) * h);
    gl.uniform3fv(u.uPaper, st.paper);
    gl.uniform3fv(u.uInk, st.ink);
    gl.uniform3fv(u.uHi, hi);
    gl.uniform1f(u.uStrength, isDark ? 0.68 : 1.0);
    gl.uniform1f(u.uTime, (performance.now() - st.t0) / 1000);
    gl.uniform4f(u.uTune, isDark ? 0.032 : 0.024, 0.08, 0.25, 0.09);
    gl.uniform1f(u.uPitch, (6 / Math.min(dpr, 1.5)) * dpr);
    gl.uniform1f(u.uFuse, st.fuse);
    gl.uniform1i(u.uFiber, 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }, []);

  const readThemeColors = useCallback(() => {
    const cs = getComputedStyle(document.documentElement);
    glStateRef.current.paper = parseCssColor(cs.getPropertyValue("--paper"), [0.06, 0.06, 0.06]);
    glStateRef.current.ink = parseCssColor(cs.getPropertyValue("--ink"), [0.95, 0.94, 0.91]);
  }, []);

  // Initialize WebGL2 VeilPaper once
  useEffect(() => {
    const panel = panelRef.current;
    const canvas = paperCanvasRef.current;
    if (!panel || !canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
    });
    if (!gl) return;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const uniforms = {};
    for (const name of [
      "uRes",
      "uTop",
      "uBot",
      "uPaper",
      "uInk",
      "uHi",
      "uStrength",
      "uTime",
      "uTune",
      "uPitch",
      "uFuse",
      "uFiber",
    ]) {
      uniforms[name] = gl.getUniformLocation(prog, name);
    }

    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, buildFiberTextureCanvas(256));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);

    const st = glStateRef.current;
    st.t0 = performance.now();
    st.gl = gl;
    st.u = uniforms;
    readThemeColors();
    panel.classList.add("veil--gl");
    renderVeilGL();

    const obs = new MutationObserver(() => {
      readThemeColors();
      renderVeilGL();
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const onResize = () => renderVeilGL();
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      obs.disconnect();
      window.removeEventListener("resize", onResize);
      gl.deleteTexture(tex);
      gl.deleteProgram(prog);
      panel.classList.remove("veil--gl");
      st.gl = null;
    };
  }, [readThemeColors, renderVeilGL]);

  // Clear recede transforms & scrim safely
  const resetMainRecede = useCallback(() => {
    const main = document.querySelector("main");
    if (main) {
      gsap.killTweensOf(main);
      gsap.set(main, { clearProps: "transform,opacity,transformOrigin" });
    }
  }, []);

  // Reveal curtain upward (`inset(0% 0% 0% 0%) -> inset(0% 0% 100% 0%)`) + fire veil:reveal
  const runReveal = useCallback(
    ({ mode = "nav", dur = REVEAL_NAV_DUR, exitBoot = false } = {}) => {
      const panel = panelRef.current;
      const dim = dimRef.current;
      const machine = navMachineRef.current;
      if (!panel) return;

      window.clearTimeout(machine.watchdog);
      machine.tl?.kill();
      veilBus.setState("revealing");

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const header = document.querySelector(".header");

      if (reduced) {
        header?.classList.remove("is-veil-nav");
        resetMainRecede();
        gsap.set(panel, { visibility: "hidden", opacity: 1, clipPath: CLIP_TOP_OFF, pointerEvents: "none" });
        if (dim) gsap.set(dim, { opacity: 0 });
        setShowBootCounter(false);
        veilBus.setState("idle");
        window.dispatchEvent(
          new CustomEvent("veil:reveal", {
            detail: { mode, wipeDur: 0, route: window.location.pathname },
          })
        );
        return;
      }

      gsap.set(panel, { visibility: "visible", opacity: 1, pointerEvents: "none" });
      glStateRef.current.fuse = 0;

      const tl = gsap.timeline({
        onComplete: () => {
          glStateRef.current.fuse = 0;
          setShowBootCounter(false);
          header?.classList.remove("is-veil-nav");
          resetMainRecede();
          gsap.set(panel, { visibility: "hidden", clipPath: CLIP_BOTTOM_EDGE, pointerEvents: "none" });
          if (dim) gsap.set(dim, { opacity: 0 });
          veilBus.setState("idle");
        },
      });
      machine.tl = tl;

      if (dim) {
        tl.to(dim, { opacity: 0, duration: 0.4, ease: "power2.out" }, 0);
      }

      if (exitBoot) {
        if (travelRef.current) {
          tl.to(
            travelRef.current,
            {
              y: -(window.innerHeight * 0.25 + 64),
              opacity: 0,
              duration: 0.65,
              ease: "expo.inOut",
            },
            0
          );
        }
        if (wordRef.current) {
          tl.to(
            wordRef.current,
            { yPercent: -115, opacity: 0, duration: 0.65, ease: "expo.inOut" },
            0
          );
        }
        const fuseObj = { v: 0 };
        tl.to(
          fuseObj,
          {
            v: 1,
            duration: dur * 0.85,
            ease: "power1.in",
            onUpdate: () => {
              glStateRef.current.fuse = fuseObj.v;
              renderVeilGL();
            },
          },
          0.08
        );
      }

      tl.to(
        panel,
        {
          clipPath: CLIP_TOP_OFF,
          duration: dur,
          ease: "expo.inOut",
          onUpdate: renderVeilGL,
        },
        0
      );

      // Dispatch veil:reveal synced at the moment curtain clears top half so Odometer,
      // About cards bottom-up cascade, Lab spiral arrival, and typography lines lock cleanly
      window.dispatchEvent(
        new CustomEvent("veil:reveal", {
          detail: {
            mode,
            wipeDur: dur,
            tl,
            route: window.location.pathname,
          },
        })
      );
    },
    [renderVeilGL, resetMainRecede]
  );

  // Two-phase transition navigator: cover() upward -> swap route while covered -> reveal()
  const navigateWithVeil = useCallback(
    (to, options = {}) => {
      const targetStr =
        typeof to === "string"
          ? to
          : `${to.pathname || "/"}${to.search || ""}${to.hash || ""}`;
      const targetUrl = new URL(targetStr, window.location.href);

      // Same page hash scroll or noop
      if (
        targetUrl.pathname === window.location.pathname &&
        targetUrl.search === window.location.search
      ) {
        if (targetUrl.hash && targetUrl.hash !== window.location.hash) {
          rrNavigate(targetStr, options);
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return;
      }

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced || options.skipVeil) {
        rrNavigate(targetStr, options);
        return;
      }

      const panel = panelRef.current;
      const dim = dimRef.current;
      const machine = navMachineRef.current;
      if (!panel || veilBus.state === "covering" || veilBus.state === "boot") return;

      const mySeq = ++machine.seq;
      machine.tl?.kill();
      window.clearTimeout(machine.watchdog);
      machine.pendingPath = targetUrl.pathname;
      machine.waitingForRouteSwap = true;
      veilBus.setState("covering");
      readThemeColors();

      const header = document.querySelector(".header");
      header?.classList.add("is-veil-nav");

      gsap.set(panel, {
        visibility: "visible",
        opacity: 1,
        clipPath: CLIP_BOTTOM_EDGE,
        pointerEvents: "auto",
      });
      renderVeilGL();

      // Recede current <main> cleanly while torn-paper sheet rises from bottom edge
      const main = document.querySelector("main");
      const tl = gsap.timeline({
        onComplete: () => {
          if (machine.seq !== mySeq) return;
          veilBus.setState("covered");
          // If route chunk/assets take >340ms while covered, trigger Carter startHold climbing odometer!
          window.clearTimeout(machine.holdTimer);
          machine.holdTimer = window.setTimeout(() => {
            if (machine.seq === mySeq && veilBus.state === "covered") {
              setShowBootCounter(true);
              requestAnimationFrame(() => {
                const strip = stripRef.current;
                const travel = travelRef.current;
                if (travel) {
                  gsap.fromTo(travel, { y: 80 }, { y: -Math.max(120, window.innerHeight * 0.42), duration: 0.9, ease: "power2.out" });
                }
                if (strip) {
                  const proxy = { idx: 0 };
                  gsap.to(proxy, {
                    idx: ODO_PROFILES.climb.cells.length - 1,
                    duration: 0.9,
                    ease: "power2.out",
                    onUpdate: () => { strip.style.transform = `translateY(${-proxy.idx}em)`; },
                  });
                }
              });
            }
          }, 340);
          rrNavigate(targetUrl.pathname + targetUrl.search + targetUrl.hash, options);
        },
      });
      machine.tl = tl;

      if (main) {
        gsap.set(main, { transformOrigin: `50% ${(window.scrollY || 0) + window.innerHeight * 0.5}px` });
        tl.to(main, { scale: 0.96, y: 10, duration: COVER_DUR, ease: "power2.inOut" }, 0);
      }
      if (dim) {
        tl.to(dim, { opacity: 0.45, duration: COVER_DUR * 0.72, ease: "power2.out" }, 0);
      }
      tl.to(
        panel,
        {
          clipPath: CLIP_COVERED,
          duration: COVER_DUR,
          ease: "expo.inOut",
          onUpdate: renderVeilGL,
        },
        0
      );

      // Watchdog ensures loader never hangs even if React Router or chunk fails
      machine.watchdog = window.setTimeout(() => {
        if (machine.seq === mySeq && veilBus.state !== "idle") {
          machine.waitingForRouteSwap = false;
          runReveal({ mode: "nav", dur: 0.5 });
        }
      }, NAV_WATCHDOG_MS);
    },
    [readThemeColors, renderVeilGL, rrNavigate, runReveal]
  );

  // Register global navigator + capture internal <a> clicks cleanly
  useEffect(() => {
    veilBus.registerNavigator(navigateWithVeil);

    const onDocumentClick = (e) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const anchor = e.target?.closest?.("a[href]");
      if (!anchor) return;
      if (anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
      if (anchor.hasAttribute("data-veil-skip")) return;

      let url;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;

      const sameDoc =
        url.pathname === window.location.pathname && url.search === window.location.search;
      if (sameDoc) return;

      e.preventDefault();
      navigateWithVeil(url.pathname + url.search + url.hash);
    };

    document.addEventListener("click", onDocumentClick, { capture: true });
    return () => {
      document.removeEventListener("click", onDocumentClick, { capture: true });
    };
  }, [navigateWithVeil]);

  // Initial First-Visit Boot Sequence
  useEffect(() => {
    const panel = panelRef.current;
    const dim = dimRef.current;
    if (!panel) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !initialBootRef.current) {
      gsap.set(panel, { visibility: "hidden", clipPath: CLIP_BOTTOM_EDGE, pointerEvents: "none" });
      if (dim) gsap.set(dim, { opacity: 0 });
      veilBus.setState("idle");
      window.dispatchEvent(
        new CustomEvent("veil:reveal", {
          detail: { mode: "boot", wipeDur: 0, route: window.location.pathname },
        })
      );
      return;
    }

    try {
      sessionStorage.setItem("kv:veil:seen", "1");
    } catch {}

    let cancelled = false;
    const machine = navMachineRef.current;
    veilBus.setState("boot");
    const header = document.querySelector(".header");
    header?.classList.add("is-veil-nav");

    gsap.set(panel, { visibility: "visible", opacity: 1, clipPath: CLIP_COVERED, pointerEvents: "auto" });
    if (dim) gsap.set(dim, { opacity: 0.4 });
    renderVeilGL();

    const strip = stripRef.current;
    const travel = travelRef.current;

    // Hard watchdog guarantee so initial boot never gets stuck
    machine.watchdog = window.setTimeout(() => {
      if (!cancelled && veilBus.state === "boot") {
        runReveal({ mode: "boot", dur: REVEAL_BOOT_DUR, exitBoot: true });
      }
    }, BOOT_WATCHDOG_MS);

    const runBoot = async () => {
      const cells = ODO_PROFILES.climb.cells;
      const rests = ODO_PROFILES.climb.rests;
      const itemH = travel?.offsetHeight || window.innerHeight * 0.12;
      const climbMax = Math.max(0, window.innerHeight - itemH - 112);

      const readiness = waitForImagesAndFonts();

      if (travel) {
        gsap.set(travel, { y: itemH + 48 });
        gsap.to(travel, { y: 0, duration: 0.5, ease: "expo.out" });
      }

      if (strip && !cancelled) {
        const proxy = { idx: 0 };
        await new Promise((resolve) => {
          const hop = gsap.timeline({ onComplete: resolve });
          machine.tl = hop;
          for (let sIdx = 1; sIdx < rests.length; sIdx++) {
            const prevIdx = rests[sIdx - 1];
            const targetIdx = rests[sIdx];
            const pct = cells[targetIdx] / 100;
            const scale = 0.85 + 0.55 * (sIdx / (rests.length - 1));
            hop.to(proxy, {
              idx: targetIdx,
              duration: (0.14 + (targetIdx - prevIdx) * 0.085) * scale,
              ease: "power2.out",
              onUpdate: () => {
                strip.style.transform = `translateY(${-proxy.idx}em)`;
                if (travel && climbMax > 0) {
                  const floorI = Math.floor(proxy.idx);
                  const ceilI = Math.min(cells.length - 1, floorI + 1);
                  const val = cells[floorI] + (cells[ceilI] - cells[floorI]) * (proxy.idx - floorI);
                  gsap.set(travel, { y: -climbMax * (val / 100) });
                }
              },
            });
            if (sIdx < rests.length - 1) {
              hop.to({}, { duration: 0.08 * scale });
            } else {
              void pct;
            }
          }
        });
      }

      await readiness;
      if (cancelled || veilBus.state !== "boot") return;
      await new Promise((r) => setTimeout(r, 160));
      if (cancelled || veilBus.state !== "boot") return;
      runReveal({ mode: "boot", dur: REVEAL_BOOT_DUR, exitBoot: true });
    };

    runBoot();

    return () => {
      cancelled = true;
      window.clearTimeout(machine.watchdog);
      machine.tl?.kill();
      header?.classList.remove("is-veil-nav");
    };
  }, [renderVeilGL, runReveal]);

  // Trigger Stage 3 reveal once React commits the new route (and critical images/fonts decode)
  useEffect(() => {
    const machine = navMachineRef.current;
    if (!machine.waitingForRouteSwap) return;
    machine.waitingForRouteSwap = false;
    machine.pendingPath = null;

    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(async () => {
        await waitForImagesAndFonts();
        if (cancelled) return;
        window.clearTimeout(machine.holdTimer);
        resetMainRecede();
        runReveal({ mode: "nav", dur: REVEAL_NAV_DUR, exitBoot: true });
      });
    });

    return () => {
      cancelled = true;
      window.clearTimeout(machine.holdTimer);
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [routeKey, location.pathname, resetMainRecede, runReveal]);

  return (
    <>
      <div ref={dimRef} className="veil-dim" aria-hidden="true" />
      <div
        ref={panelRef}
        className="veil is-js"
        data-veil-panel=""
        aria-hidden="true"
        style={{ visibility: showBootCounter ? "visible" : "hidden" }}
      >
        <canvas ref={paperCanvasRef} className="veil__paper" data-veil-paper="" />
        {showBootCounter && (
          <div ref={bootRef} className="veil__boot" data-veil-boot="">
            <span ref={wordRef} className="veil__word" data-veil-word="">
              <BrandLogo word="" animate={false} />
            </span>
            <div ref={travelRef} className="veil__travel" data-veil-travel="" aria-hidden="true">
              <span className="veil__count" data-veil-count="">
                <span className="veil__digit">
                  <span ref={stripRef} className="veil__digit-strip">
                    {ODO_PROFILES.climb.cells.map((num) => (
                      <span key={num} className="veil__digit-cell">
                        {num}
                      </span>
                    ))}
                  </span>
                </span>
              </span>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
