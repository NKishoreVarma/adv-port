import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LAB_EXPERIMENTS } from "../data/lab";
import { createLabPreviewDataUrl } from "../utils/projectArtwork";
import { LinkCircle, SectionLabel } from "../components/Primitives";
import Footer from "../components/Footer";
import "../styles/lab.scss";

export default function LabPage() {
  const [mode, setMode] = useState("wheel"); // "list" | "wheel" | "grid"
  const [hoveredId, setHoveredId] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [wheelOffset, setWheelOffset] = useState(0);
  const [targetOffset, setTargetOffset] = useState(0);

  const previews = useMemo(
    () =>
      Object.fromEntries(
        LAB_EXPERIMENTS.map((exp) => [exp.slug, createLabPreviewDataUrl(exp)])
      ),
    []
  );

  const dragRef = useRef({ active: false, startY: 0, startTarget: 0 });

  // Smooth spring animation for curved typography wheel
  useEffect(() => {
    if (mode !== "wheel") return;
    let raf = 0;
    const step = () => {
      setWheelOffset((prev) => prev + (targetOffset - prev) * 0.14);
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [mode, targetOffset]);

  const hoveredExp = LAB_EXPERIMENTS.find((e) => e.slug === hoveredId);
  const count = LAB_EXPERIMENTS.length;
  const activeIdx = ((Math.round(-wheelOffset) % count) + count) % count;
  const activeExp = LAB_EXPERIMENTS[activeIdx];

  // Build repeated ring items around active slot (-5 .. +5) for seamless circular rotation
  const ringSlots = useMemo(() => {
    const slots = [];
    for (let k = -5; k <= 5; k++) {
      const idx = ((Math.round(-wheelOffset) + k) % count + count) % count;
      const delta = k - (-wheelOffset - Math.round(-wheelOffset));
      slots.push({ k, delta, exp: LAB_EXPERIMENTS[idx] });
    }
    return slots;
  }, [wheelOffset, count]);

  return (
    <>
      <section
        className={`lab ${mode === "wheel" ? "lab--wheel" : "container"}`}
        aria-labelledby="lab-heading"
      >
        <h1 id="lab-heading" className="u-sr-only">
          Lab — Interactive Systems &amp; Shaders
        </h1>

        {mode === "wheel" && (
          <div
            className="lab__arc-stage"
            onPointerDown={(e) => {
              if (e.target.closest("a, button")) return;
              dragRef.current = { active: true, startY: e.clientY, startTarget: targetOffset };
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              const dy = e.clientY - dragRef.current.startY;
              setTargetOffset(dragRef.current.startTarget + dy * 0.012);
            }}
            onPointerUp={() => {
              if (!dragRef.current.active) return;
              dragRef.current.active = false;
              setTargetOffset((t) => Math.round(t));
            }}
            onWheel={(e) => {
              if (Math.abs(e.deltaY) < 2) return;
              e.preventDefault();
              setTargetOffset((t) => t - e.deltaY * 0.0045);
            }}
            data-cursor="SCROLL · CLICK"
          >
            <ul className="lab__arc-list">
              {ringSlots.map(({ k, delta, exp }) => {
                const angle = delta * 0.22; // radians along curved left perimeter
                const radius = 320;
                const y = Math.sin(angle) * radius * 1.15;
                const x = (Math.cos(angle) - 1) * -190;
                const isActive = Math.abs(delta) < 0.42;
                const rotDeg = angle * 16;

                return (
                  <li key={`${k}-${exp.slug}`}>
                    <Link
                      to={`/lab/${exp.slug}`}
                      className={`lab__arc-item ${isActive ? "is-active" : ""}`}
                      style={{
                        transform: `translate3d(${x}px, calc(${y}px - 50%), 0) rotate(${rotDeg}deg)`,
                        opacity: Math.max(0.18, 1 - Math.abs(delta) * 0.24),
                      }}
                      onMouseEnter={() => setTargetOffset((t) => Math.round(t) - k)}
                      data-cursor="LAUNCH"
                    >
                      <span className="lab__arc-title">{exp.name}</span>
                      <span className="lab__arc-meta">
                        <span className="chip text-mono-label">{exp.tag}</span>
                        <span className="chip text-mono-label">{exp.badge}</span>
                        <LinkCircle direction="up-right" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            {activeExp && (
              <Link
                to={`/lab/${activeExp.slug}`}
                className="lab__arc-preview"
                data-cursor="OPEN SANDBOX"
              >
                <img src={previews[activeExp.slug]} alt={`${activeExp.name} preview`} className="u-cover" />
                <div className="lab__arc-caption">
                  <span className="text-mono-label" style={{ opacity: 0.72 }}>
                    {activeExp.tag} · {activeExp.badge}
                  </span>
                  <p className="text-body-sm" style={{ margin: "4px 0 0" }}>
                    {activeExp.summary}
                  </p>
                </div>
              </Link>
            )}
          </div>
        )}

        {mode !== "wheel" && (
          <header className="lab__head">
            <div>
              <SectionLabel>Lab · Technical Sandboxes</SectionLabel>
              <h2 className="lab__title text-h1">Interactive systems &amp; shaders</h2>
            </div>
          </header>
        )}

        {mode === "list" && (
          <>
            <ul
              className="lab__list"
              onMouseMove={(e) => setMousePos({ x: e.clientX, y: e.clientY })}
              onMouseLeave={() => setHoveredId(null)}
            >
              {LAB_EXPERIMENTS.map((exp, idx) => (
                <li key={exp.slug}>
                  <Link
                    to={`/lab/${exp.slug}`}
                    className="row row--link"
                    onMouseEnter={() => setHoveredId(exp.slug)}
                    onFocus={() => setHoveredId(exp.slug)}
                    onBlur={() => setHoveredId(null)}
                    data-cursor="RUN"
                  >
                    <span className="text-mono-label u-muted" style={{ minWidth: "2.2rem" }}>
                      0{idx + 1}
                    </span>
                    <span className="row__label text-body">{exp.name}</span>
                    <span className="row__note text-caption">{exp.summary}</span>
                    <span className="row__line" aria-hidden="true" />
                    <span className="row__tags">
                      <span className="chip row__tag text-tag">{exp.tag}</span>
                      <span className="chip row__tag text-tag">{exp.year}</span>
                    </span>
                    <span className="row__link linkcircle" aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>

            <div
              className={`lab__preview-float ${hoveredExp ? "is-visible" : ""}`}
              style={{
                transform: `translate3d(${Math.min(window.innerWidth - 330, mousePos.x + 24)}px, ${Math.max(80, mousePos.y - 120)}px, 0)`,
                left: 0,
                top: 0,
              }}
              aria-hidden="true"
            >
              {hoveredExp && (
                <img src={previews[hoveredExp.slug]} alt="" className="u-cover" />
              )}
            </div>
          </>
        )}

        {mode === "grid" && (
          <div className="lab__grid">
            {LAB_EXPERIMENTS.map((exp) => (
              <Link
                key={exp.slug}
                to={`/lab/${exp.slug}`}
                className="lab-card"
                data-cursor="OPEN"
              >
                <div className="lab-card__media">
                  <img src={previews[exp.slug]} alt={`${exp.name} preview`} className="u-cover" />
                </div>
                <div className="lab-card__body">
                  <div className="lab-card__meta">
                    <span className="chip text-mono-label">{exp.tag}</span>
                    <span className="text-mono-label u-muted">{exp.year}</span>
                  </div>
                  <h2 className="lab-card__title text-h5">{exp.name}</h2>
                  <p className="lab-card__sub text-caption">{exp.summary}</p>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="lab__switcher-bar" role="group" aria-label="Lab layout view">
          {["list", "wheel", "grid"].map((m) => (
            <button
              key={m}
              type="button"
              className="lab__mode text-mono-label"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
            >
              {m.toUpperCase()}
            </button>
          ))}
        </div>
      </section>
      {mode !== "wheel" && <Footer />}
    </>
  );
}
