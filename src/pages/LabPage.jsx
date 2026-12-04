import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { LAB_EXPERIMENTS } from "../data/lab";
import { createLabPreviewDataUrl } from "../utils/projectArtwork";
import { LinkCircle } from "../components/Primitives";
import AnimatedLetters from "../components/AnimatedLetters";
import { veilBus } from "../utils/veilBus";
import "../styles/lab.scss";

const MODES = ["flat", "wheel", "grid"];
const MODE_LABELS = { flat: "List", wheel: "Wheel", grid: "Grid" };
const LAB_MODE_KEY = "kv-lab-mode";
const COLS = 6;

const wrapSigned = (val, span) => {
  const m = ((val % span) + span) % span;
  return m >= span * 0.5 ? m - span : m;
};

const dampFactor = (base, dtFrames) => 1 - Math.pow(1 - base, dtFrames);

// Exact 4-corner planar-to-barrel lens homography matching Carter's lab-index.DvtPIOjl.js
function quadMatrix3d(w, h, p00, p10, p01, p11) {
  const [x0, y0] = p00;
  const [x1, y1] = p10;
  const [x2, y2] = p01;
  const [x3, y3] = p11;

  const dx1 = x1 - x3;
  const dy1 = y1 - y3;
  const dx2 = x2 - x3;
  const dy2 = y2 - y3;
  const sx = x0 - x1 - x2 + x3;
  const sy = y0 - y1 - y2 + y3;

  const det = dx1 * dy2 - dx2 * dy1;
  const g = det ? (sx * dy2 - dx2 * sy) / det : 0;
  const hc = det ? (dx1 * sy - sx * dy1) / det : 0;

  const a = x1 - x0 + g * x1;
  const b = x2 - x0 + hc * x2;
  const d = y1 - y0 + g * y1;
  const e = y2 - y0 + hc * y2;

  return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${hc / h},0,0,1,0,${x0},${y0},0,1)`;
}

export default function LabPage() {
  // Repeat 11 unique experiments 6x -> 66 items so 6-column staggered grid wraps seamlessly with zero repeats in view
  const tiles = useMemo(() => {
    const out = [];
    for (let rep = 0; rep < 6; rep++) {
      LAB_EXPERIMENTS.forEach((exp, idx) => {
        out.push({
          ...exp,
          key: `${rep}-${exp.slug}-${idx}`,
        });
      });
    }
    return out;
  }, []);

  const previews = useMemo(
    () =>
      Object.fromEntries(
        LAB_EXPERIMENTS.map((exp) => [exp.slug, createLabPreviewDataUrl(exp)])
      ),
    []
  );

  const [mode, setMode] = useState(() => {
    try {
      const saved = localStorage.getItem(LAB_MODE_KEY);
      return MODES.includes(saved) ? saved : "grid";
    } catch {
      return "grid";
    }
  });

  const [activeSlug, setActiveSlug] = useState(LAB_EXPERIMENTS[0].slug);

  const labRef = useRef(null);
  const viewportRef = useRef(null);
  const itemRefs = useRef([]);
  const rowFaceRefs = useRef([]);
  const cardRefs = useRef([]);
  const cardImgRefs = useRef([]);
  const previewBoxRef = useRef(null);
  const previewImgRef = useRef(null);
  const modeToggleRef = useRef(null);
  const modeBgRef = useRef(null);
  const modeBtnRefs = useRef(new Map());

  // Mutable engine state shared across gsap.ticker loop
  const engRef = useRef({
    mode: "grid",
    z: { flat: 0, wheel: 0, grid: 1 },
    itemZ: [],
    rowAlpha: null,
    activeIdx: 0,
    prevPreviewSrc: "",
    // Scroll / Pan targets + smoothed values
    vTarget: 0,
    vCur: 0,
    xTarget: 0,
    xCur: 0,
    yTarget: 0,
    yCur: 0,
    vx: 0,
    vy: 0,
    lastInputAt: 0,
    dirty: true,
    // Arrival offset + bow multiplier
    arrive: { v: 0, g: 0, p: 1, bow: 1 },
    // Cursor bubble inside grid lens
    pointer: { x: 0, y: 0, cx: 0, cy: 0, t: 0, c: 0 },
    dragging: false,
    moved: false,
    suppressClick: false,
    metrics: {
      O: 1440,
      k: 900,
      A: 48,
      j: 48 * 66,
      M: 675,
      Se: 80,
      Ce: 900,
      we: 32,
      N: 243,
      P: 212,
      F: 265,
      I: 234,
      Te: 265 * 6,
      Ee: 234 * 11,
      L: 0,
      De: 300,
    },
  });

  // Update floating mode pill position smoothly
  const syncModePill = (instant = false) => {
    const bg = modeBgRef.current;
    const toggle = modeToggleRef.current;
    const btn = modeBtnRefs.current.get(mode);
    if (!bg || !toggle || !btn) return;
    const tr = toggle.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    if (instant) {
      gsap.set(bg, { x: br.left - tr.left - 4, width: br.width, height: br.height });
    } else {
      gsap.to(bg, {
        x: br.left - tr.left - 4,
        width: br.width,
        height: br.height,
        duration: 0.45,
        ease: "power3.inOut",
        overwrite: "auto",
      });
    }
  };

  useLayoutEffect(() => {
    syncModePill(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    syncModePill(false);
    try {
      localStorage.setItem(LAB_MODE_KEY, mode);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Animate preview card wipe when active item changes in flat/wheel mode
  const animatePreviewTo = (slug) => {
    const src = previews[slug];
    const box = previewBoxRef.current;
    const img = previewImgRef.current;
    if (!src || !box || !img) return;
    if (engRef.current.prevPreviewSrc === src) return;

    const prev = engRef.current.prevPreviewSrc;
    engRef.current.prevPreviewSrc = src;
    if (prev) box.style.backgroundImage = `url("${prev}")`;
    img.src = src;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      box.style.backgroundImage = "";
      return;
    }

    const rad = getComputedStyle(box).borderRadius || "16px";
    gsap.fromTo(
      img,
      { clipPath: `inset(50% 50% 50% 50% round ${rad})`, scale: 1.08 },
      {
        clipPath: `inset(0% 0% 0% 0% round ${rad})`,
        scale: 1,
        duration: 0.72,
        ease: "expo.out",
        overwrite: true,
        onComplete: () => {
          box.style.backgroundImage = "";
        },
      }
    );
  };

  // Switch between flat / wheel / grid preserving active focal anchor cleanly
  const switchMode = (nextMode) => {
    const st = engRef.current;
    if (nextMode === st.mode) return;
    const prevMode = st.mode;
    st.mode = nextMode;
    setMode(nextMode);

    const m = st.metrics;
    const S = COLS;
    const rowOf = (i) => Math.floor(i / S);
    const colOf = (i) => i % S;
    const staggerX = (r) => (r % 3) * (m.F / 3);

    if (nextMode === "grid") {
      const r = rowOf(st.activeIdx);
      st.xTarget = colOf(st.activeIdx) * m.F + staggerX(r);
      st.yTarget = r * m.I;
      if (st.z.grid < 0.02) {
        st.xCur = st.xTarget;
        st.yCur = st.yTarget;
      }
    } else if (prevMode === "grid") {
      let best = st.activeIdx;
      let bestDist = Infinity;
      for (let i = 0; i < tiles.length; i++) {
        const r = rowOf(i);
        const dx = wrapSigned(colOf(i) * m.F + staggerX(r) - st.xCur, m.Te);
        const dy = wrapSigned(r * m.I - st.yCur, m.Ee);
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDist) {
          bestDist = d2;
          best = i;
        }
      }
      st.activeIdx = best;
      setActiveSlug(tiles[best].slug);
      animatePreviewTo(tiles[best].slug);
      st.vTarget += wrapSigned(best * m.A - st.vTarget, m.j);
      if (st.z.flat + st.z.wheel < 0.02) st.vCur = st.vTarget;
    }

    if (nextMode === "wheel") {
      st.vTarget = Math.round(st.vTarget / m.A) * m.A;
    }

    st.vx = 0;
    st.vy = 0;
    st.dragging = false;
    st.dirty = true;
  };

  // Core GSAP Ticker Simulation + Input Binding
  useEffect(() => {
    const labEl = labRef.current;
    const vp = viewportRef.current;
    if (!labEl || !vp) return;

    const st = engRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const S = COLS;
    const rowsTotal = Math.ceil(tiles.length / S);
    const colOf = (i) => i % S;
    const rowOf = (i) => Math.floor(i / S);

    st.mode = mode;
    st.z = { flat: +(mode === "flat"), wheel: +(mode === "wheel"), grid: +(mode === "grid") };
    st.itemZ = tiles.map(() => ({ ...st.z }));
    st.rowAlpha = new Float32Array(tiles.length).fill(-1);

    const measure = () => {
      const O = vp.clientWidth || window.innerWidth;
      const k = vp.clientHeight || window.innerHeight;
      const firstItem = itemRefs.current[0];
      const A = firstItem?.offsetHeight || 48;
      const we = firstItem?.offsetLeft || 32;
      const j = A * tiles.length;
      const M = Math.max(k * 0.75, 320);
      const Se = Math.min(M * (1 - Math.cos(0.5)), O * 0.06);
      const Ce = Math.max(k / 2 + 2 * A, 1.35 * M);

      const capH = 30;
      const gap = Math.max(16, O * 0.015);
      const colW = (O - S * gap) / (S - 1);
      const rowW = (4 / 3) * ((k - rowsTotal * gap) / Math.max(1, rowsTotal - 1) - capH);
      const N = Math.max(Math.min(Math.max(200, 0.19 * O), 310), colW, rowW);
      const P = 0.75 * N + capH;
      const F = N + gap;
      const I = P + gap;
      const Te = S * F;
      const Ee = rowsTotal * I;

      labEl.style.setProperty("--lab-card-w", `${N}px`);
      labEl.style.setProperty("--lab-card-h", `${P}px`);

      const pb = previewBoxRef.current;
      const L = pb ? pb.offsetTop : 0;
      const De = pb ? pb.offsetHeight : 280;

      st.metrics = { O, k, A, j, M, Se, Ce, we, N, P, F, I, Te, Ee, L, De };
      st.dirty = true;
    };

    measure();
    const previewQuickY = previewBoxRef.current
      ? gsap.quickTo(previewBoxRef.current, "y", { duration: 0.52, ease: "power3.out" })
      : null;

    const placePreview = (instant = false) => {
      const pb = previewBoxRef.current;
      if (!pb) return;
      const { k, A, L, De, j, Ce, M, Ee, I } = st.metrics;
      let targetY;
      if (st.mode === "wheel") {
        targetY = k * 0.5 - De * 0.5 - L;
      } else {
        const i = st.activeIdx;
        const dV = Math.max(-Ce, Math.min(Ce, wrapSigned(i * A - st.vCur - st.arrive.v, j)));
        const yFlat = k * 0.5 + dV - A * 0.5;
        const yWheel = k * 0.5 + M * Math.sin(dV / M) - A * 0.5;
        const yGrid = k * 0.5 + wrapSigned(rowOf(i) * I - st.yCur - st.arrive.g, Ee) - st.metrics.P * 0.5;
        const blendedY = yFlat * st.z.flat + yWheel * st.z.wheel + yGrid * st.z.grid;
        targetY = blendedY + A * 0.5 - De * 0.5 - L;
      }
      const clamped = Math.max(-L + 84, Math.min(k - De - L - 68, targetY));
      if (instant || reduced) gsap.set(pb, { y: clamped });
      else previewQuickY?.(clamped);
    };

    const projectAll = () => {
      const { O, k, A, j, M, Se, Ce, we, N, P, F, I, Te, Ee } = st.metrics;
      const staggerX = (r) => (r % 3) * (F / 3);
      const vLag = reduced ? 0 : Math.max(-1, Math.min(1, (st.vTarget - st.vCur - st.arrive.v) / k));
      const { pointer: pt, arrive } = st;
      const bowFactor = 0.13 * arrive.bow;
      const bubbleRad = 1.5 * F;
      const bulgeMax = 0.22;
      const parallaxAmp = 0.05;

      const lensPoint = (lx, ly) => {
        const nx = lx / (O * 0.5);
        const ny = ly / (k * 0.5);
        const barrel = 1 + bowFactor * (nx * nx + ny * ny);
        let ax = lx * barrel;
        let ay = ly * barrel;
        if (pt.c > 0.001) {
          const dx = ax - pt.cx;
          const dy = ay - pt.cy;
          const push = bulgeMax * pt.c * Math.exp(-(dx * dx + dy * dy) / (bubbleRad * bubbleRad));
          ax += dx * push;
          ay += dy * push;
        }
        return [ax, ay];
      };

      for (let e = 0; e < tiles.length; e++) {
        const el = itemRefs.current[e];
        if (!el) continue;

        const dV = wrapSigned(e * A - st.vCur - arrive.v, j);
        const clampedV = Math.max(-Ce, Math.min(Ce, dV));
        const sz = st.itemZ[e];

        const distNorm = Math.min(1, Math.abs(clampedV) / (k * 0.75));
        const rate = st.mode === "grid" ? 0.08 : 0.115;
        const itemEase = reduced ? 1 : dampFactor(rate * (1.15 - 0.5 * distNorm), 1);

        for (const mName of MODES) {
          const target = +(mName === st.mode);
          sz[mName] += (target - sz[mName]) * itemEase;
          if (Math.abs(target - sz[mName]) < 0.001) sz[mName] = target;
          else st.dirty = true;
        }

        const faceAlpha = Math.max(0, 1 - Math.min(1, sz.grid * 2.2));
        if (Math.abs(faceAlpha - st.rowAlpha[e]) > 0.001) {
          st.rowAlpha[e] = faceAlpha;
          const face = rowFaceRefs.current[e];
          if (face) face.style.opacity = String(faceAlpha);
        }

        const yFlat = k * 0.5 + clampedV - A * 0.5 + clampedV * vLag * 0.12;
        const theta = (clampedV / M) * (1 + Math.abs(vLag) * 0.18);
        const xWheel = Se + M * (Math.cos(theta) - 1);
        const yWheel = k * 0.5 + M * Math.sin(theta) - A * 0.5;

        const r = rowOf(e);
        const xGrid = O * 0.5 + wrapSigned(colOf(e) * F + staggerX(r) - st.xCur, Te) - N * 0.5 - we;
        const yGrid = k * 0.5 + wrapSigned(r * I - st.yCur - arrive.g, Ee) - P * 0.5;

        const posX = xWheel * sz.wheel + xGrid * sz.grid;
        const posY = yFlat * sz.flat + yWheel * sz.wheel + yGrid * sz.grid;
        const rotDeg = theta * sz.wheel * (180 / Math.PI);

        const wheelFade = Math.abs(theta) > 1.35 ? 0 : 1 - Math.min(1, Math.max(0, (Math.abs(theta) - 0.5) / 0.4));
        const opacity = 1 - sz.wheel * (1 - wheelFade);
        const scaleVal = 1 - sz.wheel * (0.1 * Math.min(1, Math.abs(theta) / 0.9));

        el.style.transform = `translate3d(${posX}px, ${posY}px, 0) rotate(${rotDeg}deg) scale(${scaleVal.toFixed(4)})`;
        el.style.opacity = String(opacity);
        const hideRow = opacity < 0.02;
        el.style.visibility = hideRow ? "hidden" : "";
        el.style.pointerEvents = hideRow ? "none" : "";

        const card = cardRefs.current[e];
        const cardImg = cardImgRefs.current[e];
        if (card) {
          if (sz.grid > 0.001) {
            const leftX = xGrid + we;
            const visX = Math.max(0, Math.min(leftX + N, O) - Math.max(leftX, 0)) / N;
            const visY = Math.max(0, Math.min(yGrid + P, k) - Math.max(yGrid, 0)) / P;
            let cov = visX * visY;
            cov = cov * cov * (3 - 2 * cov);

            const dxCenter = leftX + N * 0.5 - O * 0.5;
            const dyCenter = yGrid + P * 0.5 - k * 0.5;
            const radial = Math.min(1, Math.hypot(dxCenter, dyCenter) / Math.hypot(O * 0.5, k * 0.5));
            let pop = Math.min(1, Math.max(0, (Math.min(sz.grid, arrive.p) - radial * 0.5) / 0.5));
            pop = pop * pop * (3 - 2 * pop);

            card.style.opacity = String(pop * cov);
            if (pop * cov < 0.01) {
              el.style.pointerEvents = "none";
            }

            const u = leftX - O * 0.5;
            const d = yGrid - k * 0.5;
            const gf = sz.grid;
            const corner = (cx, cy) => {
              const [wx, wy] = lensPoint(cx, cy);
              return [cx + (wx - cx) * gf - u, cy + (wy - cy) * gf - d];
            };
            const m3d = quadMatrix3d(N, P, corner(u, d), corner(u + N, d), corner(u, d + P), corner(u + N, d + P));
            const sPop = 0.94 + 0.06 * cov;
            card.style.transform = `${m3d} translate3d(${(1 - sPop) * N * 0.5}px, ${(1 - sPop) * P * 0.5 + (1 - pop) * 20}px, 0) scale(${sPop})`;

            if (cardImg && !reduced) {
              const rx = 10;
              const pShiftX = Math.max(-1, Math.min(1, (pt.cx - dxCenter) / bubbleRad)) * rx * pt.c;
              const pShiftY = Math.max(-1, Math.min(1, (pt.cy - dyCenter) / bubbleRad)) * rx * pt.c;
              const imgX = Math.max(-0.05 * N, Math.min(parallaxAmp * N, -dxCenter * parallaxAmp)) + pShiftX;
              const imgY = Math.max(-0.05 * P, Math.min(parallaxAmp * P, -dyCenter * parallaxAmp)) + pShiftY;
              cardImg.style.transform = `translate3d(${imgX}px, ${imgY}px, 0) scale(1.12)`;
            }
          } else if (card.style.opacity !== "") {
            card.style.opacity = "";
            card.style.transform = "";
            if (cardImg) cardImg.style.transform = "";
          }
        }
      }

      labEl.style.setProperty("--lab-grid-p", st.z.grid.toFixed(3));
    };

    const tick = (_, dtMs) => {
      const dtFrames = Math.min(dtMs, 50) / 16.667;
      const easeRate = reduced ? 1 : dampFactor(st.dragging ? 0.078 : 0.09, dtFrames);

      if (st.vx || st.vy) {
        const dtSec = Math.min(dtMs, 100) / 1000;
        if (st.mode === "grid") {
          st.xTarget += st.vx * dtSec;
          st.yTarget += st.vy * dtSec;
        } else {
          st.vTarget += st.vy * dtSec;
        }
        const decay = Math.exp(-dtSec / 0.45);
        st.vx *= decay;
        st.vy *= decay;
        if (Math.abs(st.vx) < 15 && Math.abs(st.vy) < 15) {
          st.vx = 0;
          st.vy = 0;
        }
      }

      if (st.mode === "wheel" && !st.dragging && !st.vy && performance.now() - st.lastInputAt > 160) {
        const snap = Math.round(st.vTarget / st.metrics.A) * st.metrics.A;
        st.vTarget += (snap - st.vTarget) * dampFactor(0.12, dtFrames);
        if (Math.abs(snap - st.vTarget) < 0.5) st.vTarget = snap;
      }

      const prevV = st.vCur;
      const prevX = st.xCur;
      const prevY = st.yCur;

      st.vCur += (st.vTarget - st.vCur) * easeRate;
      if (Math.abs(st.vTarget - st.vCur) < 0.05) st.vCur = st.vTarget;
      st.xCur += (st.xTarget - st.xCur) * easeRate;
      if (Math.abs(st.xTarget - st.xCur) < 0.05) st.xCur = st.xTarget;
      st.yCur += (st.yTarget - st.yCur) * easeRate;
      if (Math.abs(st.yTarget - st.yCur) < 0.05) st.yCur = st.yTarget;

      if (st.z.grid > 0.001 && !reduced) {
        const pcx = st.pointer.cx;
        const pcy = st.pointer.cy;
        const pc = st.pointer.c;
        st.pointer.cx += (st.pointer.x - st.pointer.cx) * dampFactor(0.12, dtFrames);
        st.pointer.cy += (st.pointer.y - st.pointer.cy) * dampFactor(0.12, dtFrames);
        const velDamp = 1 / (1 + (Math.abs(st.xTarget - st.xCur) + Math.abs(st.yTarget - st.yCur)) / 40);
        st.pointer.c += (st.pointer.t * velDamp - st.pointer.c) * dampFactor(0.08, dtFrames);
        if (Math.abs(st.pointer.t * velDamp - st.pointer.c) < 0.001) st.pointer.c = st.pointer.t * velDamp;
        if (pcx !== st.pointer.cx || pcy !== st.pointer.cy || pc !== st.pointer.c) st.dirty = true;
      } else if (st.pointer.c) {
        st.pointer.c = 0;
        st.dirty = true;
      }

      const mRate = reduced ? 1 : dampFactor(st.mode === "grid" ? 0.08 : 0.115, dtFrames);
      for (const mName of MODES) {
        const target = +(mName === st.mode);
        st.z[mName] += (target - st.z[mName]) * mRate;
        if (Math.abs(target - st.z[mName]) < 0.001) st.z[mName] = target;
        if (st.z[mName] !== target) st.dirty = true;
      }

      if (st.vCur !== prevV || st.xCur !== prevX || st.yCur !== prevY) st.dirty = true;

      if (st.dirty) {
        st.dirty = false;
        projectAll();
        if (st.mode === "wheel") {
          const idx = ((Math.round(st.vCur / st.metrics.A) % tiles.length) + tiles.length) % tiles.length;
          if (idx !== st.activeIdx) {
            st.activeIdx = idx;
            setActiveSlug(tiles[idx].slug);
            animatePreviewTo(tiles[idx].slug);
          }
        }
        if (st.mode !== "grid") placePreview(false);
      }
    };

    // Veil arrival choreography (bow expansion + downward drop)
    const playArrive = () => {
      if (reduced) return;
      st.dirty = true;
      if (st.mode === "grid") {
        st.arrive.g = -st.metrics.I * 1.35;
        st.arrive.p = 0;
        st.arrive.bow = 2.1;
        gsap.to(st.arrive, { g: 0, duration: 2.1, ease: "expo.out", onUpdate: () => { st.dirty = true; } });
        gsap.to(st.arrive, { bow: 1, duration: 2.1, ease: "expo.out", onUpdate: () => { st.dirty = true; } });
        gsap.to(st.arrive, { p: 1, duration: 1.35, ease: "power2.out", delay: 0.08, onUpdate: () => { st.dirty = true; } });
      } else {
        st.arrive.v = -st.metrics.A * 4.2;
        gsap.to(st.arrive, { v: 0, duration: 2.1, ease: "expo.out", onUpdate: () => { st.dirty = true; } });
      }
    };

    if (veilBus.active) {
      window.addEventListener("veil:reveal", playArrive, { once: true });
    } else {
      playArrive();
    }

    // Event handlers for wheel, drag-pan with momentum, cursor lens, and resize
    let startX = 0;
    let startY = 0;
    let origX = 0;
    let origY = 0;
    let lastX = 0;
    let lastY = 0;
    let lastT = 0;
    let velX = 0;
    let velY = 0;

    const onWheel = (e) => {
      e.preventDefault();
      if (st.dragging) return;
      const mult = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? st.metrics.k : 1;
      st.vx = 0;
      st.vy = 0;
      if (st.mode === "grid") {
        st.xTarget += e.deltaX * mult;
        st.yTarget += e.deltaY * mult;
      } else {
        st.vTarget += e.deltaY * mult;
      }
      st.lastInputAt = performance.now();
    };

    const onDown = (e) => {
      if ((e.pointerType === "mouse" && e.button !== 0) || e.target.closest("[data-lab-mode-toggle]")) return;
      st.dragging = true;
      st.moved = false;
      st.suppressClick = false;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = performance.now();
      velX = 0;
      velY = 0;
      st.vx = 0;
      st.vy = 0;
      origX = st.xCur;
      origY = st.mode === "grid" ? st.yCur : st.vCur;
    };

    const onMove = (e) => {
      if (finePointer) {
        const rect = vp.getBoundingClientRect();
        st.pointer.x = e.clientX - rect.left - st.metrics.O * 0.5;
        st.pointer.y = e.clientY - rect.top - st.metrics.k * 0.5;
        st.pointer.t = 1;
      }
      if (!st.dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!st.moved && Math.abs(dx) + Math.abs(dy) > 6) {
        st.moved = true;
        labEl.dataset.labDragging = "";
      }
      const now = performance.now();
      const dt = Math.max(1, now - lastT);
      const blend = Math.min(1, dt / 80);
      velX = velX * (1 - blend) + ((e.clientX - lastX) / dt) * 1000 * blend;
      velY = velY * (1 - blend) + ((e.clientY - lastY) / dt) * 1000 * blend;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = now;

      if (st.mode === "grid") {
        st.xTarget = origX - dx;
        st.yTarget = origY - dy;
      } else {
        st.vTarget = origY - dy;
      }
      st.lastInputAt = now;
    };

    const onUp = () => {
      if (!st.dragging) return;
      st.dragging = false;
      st.suppressClick = st.moved;
      delete labEl.dataset.labDragging;
      if (st.moved && !reduced && performance.now() - lastT < 90) {
        const cap = (v) => Math.max(-3200, Math.min(3200, v));
        if (st.mode === "grid") st.vx = -cap(velX);
        st.vy = -cap(velY);
        st.lastInputAt = performance.now();
      }
      window.setTimeout(() => {
        st.suppressClick = false;
      }, 60);
    };

    const onKey = (e) => {
      if (st.mode === "grid" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        st.vTarget = Math.round(st.vTarget / st.metrics.A) * st.metrics.A + (e.key === "ArrowDown" ? st.metrics.A : -st.metrics.A);
        st.vy = 0;
        st.lastInputAt = performance.now();
        st.dirty = true;
      }
    };

    const onLeave = () => {
      st.pointer.t = 0;
    };

    labEl.addEventListener("wheel", onWheel, { passive: false });
    labEl.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    vp.addEventListener("pointerleave", onLeave, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", measure, { passive: true });

    projectAll();
    placePreview(true);
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      gsap.killTweensOf(st.arrive);
      labEl.removeEventListener("wheel", onWheel);
      labEl.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      vp.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tiles]);

  return (
    <section
      ref={labRef}
      className="lab bleed-full"
      aria-label="Lab experiments"
      data-lab=""
      data-lab-cols={COLS}
      data-lab-mode={mode}
    >
      <h1 className="u-sr-only">Lab :: Interactive Experiments</h1>

      <div ref={viewportRef} className="lab__viewport" data-lab-viewport="">
        <div className="lab__list" data-lab-list="">
          {tiles.map((item, idx) => {
            const isActive = item.slug === activeSlug;
            return (
              <a
                key={item.key}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                href={`/lab/${item.slug}`}
                className={`lab__item ${isActive ? "is-active" : ""}`}
                data-lab-item=""
                draggable={false}
                onPointerEnter={() => {
                  const st = engRef.current;
                  if (st.mode === "flat") {
                    st.activeIdx = idx;
                    setActiveSlug(item.slug);
                    animatePreviewTo(item.slug);
                  }
                }}
                onClick={(e) => {
                  if (engRef.current.suppressClick) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                  }
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  const st = engRef.current;
                  if (st.mode === "wheel" && st.activeIdx !== idx) {
                    st.activeIdx = idx;
                    setActiveSlug(item.slug);
                    animatePreviewTo(item.slug);
                    st.vTarget += wrapSigned(idx * st.metrics.A - st.vTarget, st.metrics.j);
                    st.dirty = true;
                    return;
                  }
                  veilBus.navigate(`/lab/${item.slug}`);
                }}
                data-cursor="OPEN"
              >
                <span
                  ref={(el) => {
                    rowFaceRefs.current[idx] = el;
                  }}
                  className="lab__row-face"
                >
                  <span className="lab__name">
                    <AnimatedLetters text={item.name} mode="roll" />
                  </span>
                  <span className="lab__meta" aria-hidden="true">
                    <span className="chip text-meta">{item.tag}</span>
                    {item.badge && <span className="chip chip--pill text-meta">{item.badge}</span>}
                    <LinkCircle direction="up-right" />
                  </span>
                </span>

                <span
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  className="lab__card"
                  aria-hidden="true"
                >
                  <span className="lab__card-media">
                    <img
                      ref={(el) => {
                        cardImgRefs.current[idx] = el;
                      }}
                      className="u-cover"
                      src={previews[item.slug]}
                      alt=""
                      decoding="async"
                      draggable={false}
                    />
                  </span>
                  <span className="lab__card-cap">
                    <span className="lab__card-name text-meta">{item.name}</span>
                    <span className="lab__card-tags">
                      <span className="chip text-meta">{item.tag}</span>
                      {item.badge && <span className="chip chip--pill text-meta">{item.badge}</span>}
                    </span>
                  </span>
                </span>
              </a>
            );
          })}
        </div>

        {/* Sticky / Floating Preview Frame for List & Wheel Modes */}
        <a
          ref={previewBoxRef}
          href={`/lab/${activeSlug}`}
          className="lab__preview"
          data-lab-preview=""
          aria-label={`Open ${activeSlug} experiment`}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            veilBus.navigate(`/lab/${activeSlug}`);
          }}
        >
          <img
            ref={previewImgRef}
            className="lab__preview-img u-cover"
            data-lab-preview-img=""
            src={previews[activeSlug]}
            alt=""
            decoding="async"
          />
        </a>

        {/* Mode Toggle Capsule: LIST | WHEEL | GRID */}
        <div
          ref={modeToggleRef}
          className="lab__mode-toggle"
          data-lab-mode-toggle=""
          role="group"
          aria-label="Lab view mode"
        >
          <span ref={modeBgRef} className="lab__mode-bg" data-lab-mode-bg="" aria-hidden="true" />
          {MODES.map((m) => (
            <button
              key={m}
              ref={(el) => el && modeBtnRefs.current.set(m, el)}
              type="button"
              className="lab__mode-btn text-mono-label"
              data-lab-mode-set={m}
              aria-pressed={mode === m}
              onClick={() => switchMode(m)}
            >
              {MODE_LABELS[m].toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
