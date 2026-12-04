import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getLabBySlug, LAB_EXPERIMENTS } from "../data/lab";
import { SectionLabel } from "../components/Primitives";
import Footer from "../components/Footer";
import "../styles/lab.scss";

export default function LabDetailPage() {
  const { slug } = useParams();
  const exp = getLabBySlug(slug) || LAB_EXPERIMENTS[0];
  const canvasRef = useRef(null);

  const [intensity, setIntensity] = useState(65);
  const [speed, setSpeed] = useState(50);
  const [paused, setPaused] = useState(false);
  const pointerRef = useRef({ x: 0.5, y: 0.5, active: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let raf = 0;
    let time = 0;

    // Seed simulation entities tailored to experiment slug
    const nodes = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 0.618) % 1,
      y: ((i * 0.381) % 1),
      vx: 0,
      vy: 0,
      phase: i * 0.7,
    }));

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = (canvas.width = canvas.clientWidth * dpr);
      const h = (canvas.height = canvas.clientHeight * dpr);

      if (!paused) time += 0.016 * (0.4 + speed / 60);

      const cs = getComputedStyle(document.documentElement);
      const paper = cs.getPropertyValue("--surface").trim() || "#191919";
      const ink = cs.getPropertyValue("--ink").trim() || "#f7f7f7";
      const mint = cs.getPropertyValue("--accent-mint").trim() || "#6aafa0";
      const coral = cs.getPropertyValue("--accent-coral").trim() || "#e06a4a";

      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, w, h);

      const px = pointerRef.current.x * w;
      const py = pointerRef.current.y * h;
      const k = intensity / 100;

      if (exp.slug === "vector-field" || exp.slug === "orbital-shader") {
        // Cosine/vector force field or orbital contour lines
        const cols = 18;
        const rows = 11;
        for (let ix = 0; ix < cols; ix++) {
          for (let iy = 0; iy < rows; iy++) {
            const x = ((ix + 0.5) / cols) * w;
            const y = ((iy + 0.5) / rows) * h;
            const dx = px - x;
            const dy = py - y;
            const d = Math.hypot(dx, dy) + 1;
            const baseAngle = Math.sin(ix * 0.35 + time) + Math.cos(iy * 0.35 - time);
            const pull = Math.atan2(dy, dx);
            const blend = pointerRef.current.active ? Math.min(1, 240 / d) * k : 0;
            const angle = baseAngle * (1 - blend) + pull * blend;
            const len = (10 + 18 * k) * dpr;

            ctx.strokeStyle = exp.slug === "vector-field" ? mint : coral;
            ctx.globalAlpha = 0.28 + 0.55 * (1 - Math.min(1, d / (w * 0.65)));
            ctx.lineWidth = 1.6 * dpr;
            ctx.beginPath();
            ctx.moveTo(x - Math.cos(angle) * len * 0.5, y - Math.sin(angle) * len * 0.5);
            ctx.lineTo(x + Math.cos(angle) * len * 0.5, y + Math.sin(angle) * len * 0.5);
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
      } else if (exp.slug === "neural-gate") {
        // Sparse activation gating visualizer (ASC-007 inspired)
        const layers = [4, 7, 7, 3];
        const threshold = 0.25 + k * 0.55;
        const coords = layers.map((count, li) =>
          Array.from({ length: count }, (_, ni) => ({
            x: ((li + 1) / (layers.length + 1)) * w,
            y: ((ni + 1) / (count + 1)) * h,
            active: Math.abs(Math.sin(time * 1.4 + li * 1.3 + ni * 0.9)) > threshold,
          }))
        );

        for (let l = 0; l < coords.length - 1; l++) {
          coords[l].forEach((a) => {
            coords[l + 1].forEach((b) => {
              const both = a.active && b.active;
              ctx.strokeStyle = both ? mint : ink;
              ctx.globalAlpha = both ? 0.65 : 0.08;
              ctx.lineWidth = both ? 2 * dpr : 1 * dpr;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            });
          });
        }

        coords.flat().forEach((n) => {
          ctx.globalAlpha = 1;
          ctx.fillStyle = n.active ? mint : ink;
          ctx.beginPath();
          ctx.arc(n.x, n.y, (n.active ? 7 : 4) * dpr, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (exp.slug === "tactile-dial") {
        // Detent rotary notch visualizer
        const cx = w * 0.5;
        const cy = h * 0.5;
        const r = Math.min(w, h) * 0.34;
        const ticks = Math.round(12 + k * 24);
        const curAngle = time * 0.8 + (pointerRef.current.x - 0.5) * 4;

        for (let i = 0; i < ticks; i++) {
          const a = (i / ticks) * Math.PI * 2;
          const dist = Math.abs(Math.atan2(Math.sin(a - curAngle), Math.cos(a - curAngle)));
          const active = dist < 0.25;
          ctx.strokeStyle = active ? coral : ink;
          ctx.globalAlpha = active ? 1 : 0.25;
          ctx.lineWidth = (active ? 3 : 1.5) * dpr;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * (r - 12 * dpr), cy + Math.sin(a) * (r - 12 * dpr));
          ctx.lineTo(cx + Math.cos(a) * (r + (active ? 18 : 6) * dpr), cy + Math.sin(a) * (r + (active ? 18 : 6) * dpr));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = mint;
        ctx.lineWidth = 2.5 * dpr;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(curAngle) * r * 0.72, cy + Math.sin(curAngle) * r * 0.72);
        ctx.stroke();
      } else {
        // Spring matrix / live cursor repulsion lattice
        const cols = 10;
        const rows = 6;
        nodes.slice(0, cols * rows).forEach((node, i) => {
          const ix = i % cols;
          const iy = Math.floor(i / cols);
          const restX = ((ix + 1) / (cols + 1)) * w;
          const restY = ((iy + 1) / (rows + 1)) * h;
          const nx = node.x * w || restX;
          const ny = node.y * h || restY;

          const dx = nx - px;
          const dy = ny - py;
          const dist = Math.hypot(dx, dy) + 1;
          const force = pointerRef.current.active && dist < 240 ? (1 - dist / 240) * 18 * k : 0;

          node.vx = (node.vx + (restX - nx) * 0.08 + (dx / dist) * force) * 0.78;
          node.vy = (node.vy + (restY - ny) * 0.08 + (dy / dist) * force) * 0.78;
          node.x = (nx + node.vx) / w;
          node.y = (ny + node.vy) / h;

          ctx.fillStyle = Math.hypot(node.vx, node.vy) > 1.2 ? coral : mint;
          ctx.beginPath();
          ctx.arc(node.x * w, node.y * h, 4.5 * dpr, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [exp.slug, intensity, speed, paused]);

  return (
    <>
      <section className="lab-detail container" aria-labelledby="lab-detail-title">
        <Link to="/lab" className="proj__back text-mono-label">
          ← Back to Lab index
        </Link>

        <div className="proj__eyebrow">
          <span className="chip text-mono-label">{exp.tag}</span>
          <span className="chip text-tag">{exp.badge}</span>
          <span className="chip text-tag">{exp.year}</span>
        </div>
        <h1 id="lab-detail-title" className="text-h1" style={{ margin: "var(--s-8) 0 var(--s-8)" }}>
          {exp.name}
        </h1>
        <p className="text-lead u-muted" style={{ margin: 0, maxWidth: "42rem" }}>
          {exp.summary}
        </p>

        <div className="lab-detail__layout">
          <div
            className="lab-detail__canvas-wrap"
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              pointerRef.current = {
                x: (e.clientX - r.left) / r.width,
                y: (e.clientY - r.top) / r.height,
                active: true,
              };
            }}
            onPointerLeave={() => {
              pointerRef.current.active = false;
            }}
            data-cursor="INTERACT"
          >
            <canvas ref={canvasRef} className="lab-detail__canvas" />
          </div>

          <aside className="lab-detail__panel">
            <SectionLabel>Live Parameters</SectionLabel>
            <p className="text-body-sm" style={{ marginTop: "var(--s-12)", color: "var(--ink-muted)" }}>
              {exp.description}
            </p>

            <div className="lab-detail__ctrl">
              <label htmlFor="lab-intensity" className="text-mono-label">
                Intensity / Threshold ({intensity}%)
              </label>
              <input
                id="lab-intensity"
                type="range"
                min="10"
                max="100"
                value={intensity}
                onChange={(e) => setIntensity(Number(e.target.value))}
                className="lab-detail__range"
              />
            </div>

            <div className="lab-detail__ctrl">
              <label htmlFor="lab-speed" className="text-mono-label">
                Time Scale ({speed}%)
              </label>
              <input
                id="lab-speed"
                type="range"
                min="10"
                max="100"
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="lab-detail__range"
              />
            </div>

            <div className="lab-detail__ctrl" style={{ display: "flex", gap: "var(--s-8)", flexWrap: "wrap" }}>
              <button
                type="button"
                className="stamp__btn text-mono-label"
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? "Resume sim" : "Pause sim"}
              </button>
              <button
                type="button"
                className="stamp__btn text-mono-label"
                onClick={() => {
                  setIntensity(65);
                  setSpeed(50);
                  setPaused(false);
                }}
              >
                Reset defaults
              </button>
            </div>

            <div className="proj__stack" style={{ marginTop: "var(--s-20)" }}>
              {exp.controls.map((s) => (
                <span key={s} className="chip text-tag">{s}</span>
              ))}
            </div>
          </aside>
        </div>
      </section>
      <Footer />
    </>
  );
}
