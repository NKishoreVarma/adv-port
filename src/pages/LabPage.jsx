import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { LAB_EXPERIMENTS } from "../data/lab";
import { createLabPreviewDataUrl } from "../utils/projectArtwork";
import { LinkCircle, RollText, SectionLabel } from "../components/Primitives";
import AnimatedLetters from "../components/AnimatedLetters";
import Footer from "../components/Footer";
import { veilBus } from "../utils/veilBus";
import "../styles/lab.scss";

export default function LabPage() {
  const [mode, setMode] = useState("wheel"); // "list" | "wheel" | "grid"
  const [hoveredId, setHoveredId] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [wheelOffset, setWheelOffset] = useState(0);
  const [targetOffset, setTargetOffset] = useState(0);

  const switcherRef = useRef(null);
  const modePillRef = useRef(null);
  const modeBtnRefs = useRef(new Map());
  const gridCardRefs = useRef([]);
  const arcListRef = useRef(null);
  const wheelInitRef = useRef(false);

  const previews = useMemo(
    () =>
      Object.fromEntries(
        LAB_EXPERIMENTS.map((exp) => [exp.slug, createLabPreviewDataUrl(exp)])
      ),
    []
  );

  const dragRef = useRef({ active: false, startY: 0, startTarget: 0, velocity: 0 });

  // Sliding GSAP mode capsule pill (matching Carter lab-index.DvtPIOjl.js [data-lab-mode-bg])
  const updateModePill = useCallback(() => {
    const pill = modePillRef.current;
    const btn = modeBtnRefs.current.get(mode);
    const parent = switcherRef.current;
    if (!pill || !btn || !parent) return;
    const pr = parent.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    gsap.to(pill, {
      x: br.left - pr.left - 4,
      width: br.width,
      height: br.height,
      duration: 0.42,
      ease: "expo.out",
      overwrite: "auto",
    });
  }, [mode]);

  useLayoutEffect(() => {
    updateModePill();
  }, [updateModePill]);

  useEffect(() => {
    window.addEventListener("resize", updateModePill, { passive: true });
    return () => window.removeEventListener("resize", updateModePill);
  }, [updateModePill]);

  // Smooth spring animation for curved typography wheel + arrow key stepping
  useEffect(() => {
    if (mode !== "wheel") return;
    let raf = 0;
    const step = () => {
      setWheelOffset((prev) => prev + (targetOffset - prev) * 0.14);
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);

    const onKey = (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        setTargetOffset((t) => Math.round(t) - 1);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        setTargetOffset((t) => Math.round(t) + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [mode, targetOffset]);

  // Spiral bow entrance synchronized with veil:reveal on first mount
  useEffect(() => {
    if (mode !== "wheel" || wheelInitRef.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      wheelInitRef.current = true;
      return;
    }

    const triggerSpiral = () => {
      if (wheelInitRef.current) return;
      wheelInitRef.current = true;
      setWheelOffset(-2.2);
      setTargetOffset(0);
    };

    if (veilBus.active) {
      const onReveal = () => triggerSpiral();
      window.addEventListener("veil:reveal", onReveal, { once: true });
      const fallback = window.setTimeout(triggerSpiral, 1400);
      return () => {
        window.removeEventListener("veil:reveal", onReveal);
        window.clearTimeout(fallback);
      };
    }

    triggerSpiral();
  }, [mode]);

  // Carter matrix3d barrel/lens hover warp on Grid cards (fine pointer desktop only)
  useEffect(() => {
    if (mode !== "grid") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (reduced || !fine) return;

    const cards = gridCardRefs.current.filter(Boolean);
    gsap.fromTo(
      cards,
      { y: 28, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.72, stagger: 0.045, ease: "expo.out", clearProps: "transform,opacity" }
    );

    const onMove = (e) => {
      const vx = (e.clientX / window.innerWidth - 0.5) * 2;
      const vy = (e.clientY / window.innerHeight - 0.5) * 2;
      cards.forEach((card) => {
        const r = card.getBoundingClientRect();
        const cx = (r.left + r.width * 0.5) / window.innerWidth - 0.5;
        const cy = (r.top + r.height * 0.5) / window.innerHeight - 0.5;
        const dist = Math.hypot(cx - vx * 0.5, cy - vy * 0.5);
        const bow = Math.max(0, 1 - dist * 1.45);
        const rx = (cy - vy * 0.3) * 6 * bow;
        const ry = (vx * 0.3 - cx) * 7 * bow;
        gsap.to(card, {
          rotationX: rx,
          rotationY: ry,
          z: bow * 10,
          duration: 0.45,
          ease: "power2.out",
          transformPerspective: 900,
          overwrite: "auto",
        });
      });
    };

    const resetAll = () => {
      cards.forEach((card) => {
        gsap.to(card, { rotationX: 0, rotationY: 0, z: 0, duration: 0.6, ease: "expo.out" });
      });
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", resetAll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", resetAll);
    };
  }, [mode]);

  const hoveredExp = LAB_EXPERIMENTS.find((e) => e.slug === hoveredId);
  const count = LAB_EXPERIMENTS.length;
  const activeIdx = ((Math.round(-wheelOffset) % count) + count) % count;
  const activeExp = LAB_EXPERIMENTS[activeIdx];

  const ringSlots = useMemo(() => {
    const slots = [];
    for (let k = -5; k <= 5; k++) {
      const idx = (((Math.round(-wheelOffset) + k) % count) + count) % count;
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
        data-lab=""
      >
        <h1 id="lab-heading" className="u-sr-only">
          Lab — Interactive Systems &amp; Shaders
        </h1>

        {mode === "wheel" && (
          <div
            className="lab__arc-stage"
            data-lab-viewport=""
            onPointerDown={(e) => {
              if (e.target.closest("a, button")) return;
              dragRef.current = {
                active: true,
                startY: e.clientY,
                startTarget: targetOffset,
                velocity: 0,
              };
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
            <div className="lab__wheel-head text-mono-label">
              <span>LAB INDEX · N°0{activeIdx + 1} / 0{count}</span>
              <span className="u-muted">DRAG, SCROLL OR ↑↓ KEYS</span>
            </div>

            <ul ref={arcListRef} className="lab__arc-list" data-lab-list="">
              {ringSlots.map(({ k, delta, exp }) => {
                const angle = delta * 0.22;
                const radius = 330;
                const y = Math.sin(angle) * radius * 1.15;
                const x = (Math.cos(angle) - 1) * -195;
                const isActive = Math.abs(delta) < 0.42;
                const rotDeg = angle * 16;

                return (
                  <li key={`${k}-${exp.slug}`}>
                    <Link
                      to={`/lab/${exp.slug}`}
                      className={`lab__arc-item ${isActive ? "is-active" : ""}`}
                      data-lab-item=""
                      style={{
                        transform: `translate3d(${x}px, calc(${y}px - 50%), 0) rotate(${rotDeg}deg)`,
                        opacity: Math.max(0.16, 1 - Math.abs(delta) * 0.24),
                      }}
                      onMouseEnter={() => setTargetOffset((t) => Math.round(t) - k)}
                      data-cursor="LAUNCH"
                    >
                      <span className="lab__arc-idx text-mono-label">
                        {String(((activeIdx + k) % count + count) % count + 1).padStart(2, "0")}
                      </span>
                      <span className="lab__arc-title">
                        <AnimatedLetters text={exp.name} mode="roll" />
                      </span>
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
                key={activeExp.slug}
                to={`/lab/${activeExp.slug}`}
                className="lab__arc-preview"
                data-lab-preview=""
                data-cursor="OPEN SANDBOX"
              >
                <img
                  src={previews[activeExp.slug]}
                  alt={`${activeExp.name} preview`}
                  className="u-cover lab__arc-img"
                  data-lab-preview-img=""
                />
                <div className="lab__arc-caption">
                  <span className="text-mono-label" style={{ opacity: 0.72 }}>
                    {activeExp.tag} · {activeExp.badge} · {activeExp.year}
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
              <h2 className="lab__title text-h1">
                <AnimatedLetters text="Interactive systems & shaders" mode="tactile" strength={3.2} />
              </h2>
            </div>
            <span className="text-mono-label u-muted">{count} LIVE MODULES</span>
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
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="row__label text-body">
                      <AnimatedLetters text={exp.name} mode="roll" />
                    </span>
                    <span className="row__note text-caption">{exp.summary}</span>
                    <span className="row__line" aria-hidden="true" />
                    <span className="row__tags">
                      <span className="chip row__tag text-tag">{exp.tag}</span>
                      <span className="chip row__tag text-tag">{exp.badge}</span>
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
            {LAB_EXPERIMENTS.map((exp, idx) => (
              <Link
                key={exp.slug}
                ref={(el) => {
                  gridCardRefs.current[idx] = el;
                }}
                to={`/lab/${exp.slug}`}
                className="lab-card"
                data-cursor="OPEN"
              >
                <div className="lab-card__media">
                  <img src={previews[exp.slug]} alt={`${exp.name} preview`} className="u-cover" />
                </div>
                <div className="lab-card__body">
                  <div className="lab-card__meta">
                    <span className="chip text-mono-label">{exp.tag} · {exp.badge}</span>
                    <span className="text-mono-label u-muted">{exp.year}</span>
                  </div>
                  <h2 className="lab-card__title text-h5">
                    <AnimatedLetters text={exp.name} mode="roll" />
                  </h2>
                  <p className="lab-card__sub text-caption">{exp.summary}</p>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div
          ref={switcherRef}
          className="lab__switcher-bar"
          role="group"
          aria-label="Lab layout view"
          data-lab-mode-toggle=""
        >
          <span ref={modePillRef} className="lab__mode-bg" data-lab-mode-bg="" aria-hidden="true" />
          {["list", "wheel", "grid"].map((m) => (
            <button
              key={m}
              ref={(el) => el && modeBtnRefs.current.set(m, el)}
              type="button"
              className="lab__mode text-mono-label"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
            >
              <RollText text={m.toUpperCase()} />
            </button>
          ))}
        </div>
      </section>
      {mode !== "wheel" && <Footer />}
    </>
  );
}
