import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { PROFILE } from "../data/profile";
import kishorePortrait from "../assets/images/kishore-portrait.png";
import { ArrowRoll, RollText, SectionLabel, SignatureMark } from "../components/Primitives";
import AnimatedLetters from "../components/AnimatedLetters";
import Footer from "../components/Footer";
import { veilBus } from "../utils/veilBus";
import "../styles/about.scss";

const DEFAULT_CARDS = {
  stamp: { x: 24, y: 18, r: -2.2, z: 3 },
  telemetry: { x: 430, y: 8, r: 1.8, z: 2 },
  console: { x: 820, y: 34, r: -1.3, z: 4 },
};

export default function AboutPage() {
  const [cards, setCards] = useState(DEFAULT_CARDS);
  const [hoveredId, setHoveredId] = useState(null);
  const [draggingId, setDraggingId] = useState(null);
  const [zoomedCard, setZoomedCard] = useState(null); // { id, x, y }
  const zoomedId = zoomedCard?.id ?? null;
  const [activePillarIdx, setActivePillarIdx] = useState(0);
  const [openModal, setOpenModal] = useState(null); // "record" | "skills" | "letter" | null
  const [isMobileStack, setIsMobileStack] = useState(false);

  const boardRef = useRef(null);
  const cardRefs = useRef(new Map());
  const waveCanvasRef = useRef(null);
  const dialogRef = useRef(null);
  const arrivalPlayedRef = useRef(false);

  const dragState = useRef({
    id: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    origX: 0,
    origY: 0,
    moved: 0,
    tilt: 0,
    zTop: 12,
  });

  // Deterministic engineering cadence grid
  const matrixLevels = useMemo(() => {
    const out = [];
    for (let i = 0; i < 56; i++) {
      out.push((i * 37 + 13) % 5);
    }
    return out;
  }, []);

  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth <= 960;
      setIsMobileStack(mobile);
      if (mobile) setZoomedCard(null);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const computeBoardPositions = useCallback((bw) => {
    if (bw >= 1160) {
      return {
        stamp: { x: 18, y: 20, r: -2.2, z: 3 },
        telemetry: { x: Math.round(bw * 0.36), y: 8, r: 1.8, z: 2 },
        console: { x: Math.round(bw - 418), y: 42, r: -1.4, z: 4 },
      };
    }
    return {
      stamp: { x: 10, y: 14, r: -2.0, z: 3 },
      telemetry: { x: Math.max(380, bw - 375), y: 6, r: 1.5, z: 2 },
      console: { x: Math.max(360, bw - 410), y: 345, r: -1.2, z: 4 },
    };
  }, []);

  useEffect(() => {
    const fitBoard = () => {
      const board = boardRef.current;
      if (!board || window.innerWidth <= 960) return;
      setCards(computeBoardPositions(board.clientWidth));
    };
    fitBoard();
    window.addEventListener("resize", fitBoard);
    return () => window.removeEventListener("resize", fitBoard);
  }, [computeBoardPositions]);

  // Carter canvas.Dho2iF2r.js bottom-up staggered card arrival synchronized to veil:reveal
  useEffect(() => {
    if (arrivalPlayedRef.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      arrivalPlayedRef.current = true;
      return;
    }

    const keys = ["stamp", "telemetry", "console"];
    const els = keys.map((k) => cardRefs.current.get(k)).filter(Boolean);
    if (!els.length) return;

    const dropOffset = Math.max(360, window.innerHeight * 0.72);
    gsap.set(els, {
      y: dropOffset,
      opacity: 0,
      scale: 0.96,
    });

    const playArrive = (delaySec = 0) => {
      if (arrivalPlayedRef.current) return;
      arrivalPlayedRef.current = true;
      els.forEach((el, idx) => {
        const tilt = idx % 2 === 0 ? -4 : 4;
        gsap.fromTo(
          el,
          { y: dropOffset, opacity: 0, scale: 0.96, rotation: tilt },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            rotation: 0,
            duration: 1.15,
            delay: delaySec + idx * 0.14,
            ease: "expo.out",
            clearProps: "opacity,scale,rotation,y,transform",
          }
        );
      });
    };

    if (veilBus.active) {
      const onReveal = (evt) => {
        const wipe = evt?.detail?.wipeDur ?? 0;
        playArrive(wipe * 0.35);
      };
      window.addEventListener("veil:reveal", onReveal, { once: true });
      const fallbackTimer = window.setTimeout(() => playArrive(0), 1800);
      return () => {
        window.removeEventListener("veil:reveal", onReveal);
        window.clearTimeout(fallbackTimer);
      };
    }

    playArrive(0.06);
  }, [isMobileStack]);

  // Waveform animation on Console Deck
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let raf = 0;

    const draw = (t) => {
      const w = (canvas.width = canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
      const h = (canvas.height = canvas.clientHeight * Math.min(window.devicePixelRatio || 1, 2));
      ctx.clearRect(0, 0, w, h);

      const cs = getComputedStyle(document.documentElement);
      const ink = cs.getPropertyValue("--ink").trim() || "#f7f7f7";
      const mint = cs.getPropertyValue("--accent-mint").trim() || "#6aafa0";

      ctx.strokeStyle = mint;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const freq = 0.015 + activePillarIdx * 0.006;
      const amp = h * 0.28;
      for (let x = 0; x <= w; x += 3) {
        const env = Math.sin((x / w) * Math.PI);
        const y =
          h * 0.5 +
          Math.sin(x * freq + t * 0.004) * amp * env +
          Math.cos(x * freq * 2.1 - t * 0.0025) * amp * 0.35 * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.14;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.stroke();
      ctx.globalAlpha = 1;

      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [activePillarIdx]);

  // Modal dialog control via native <dialog>.showModal() + frank-card expo.out slide-up
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (openModal && !dialog.open) {
      dialog.showModal();
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduced) {
        gsap.fromTo(
          dialog,
          { y: Math.min(240, window.innerHeight * 0.35), opacity: 0 },
          { y: 0, opacity: 1, duration: 0.65, ease: "expo.out", clearProps: "transform,opacity" }
        );
      }
    } else if (!openModal && dialog.open) {
      dialog.close();
    }
  }, [openModal]);

  // Escape exits card focus zoom
  useEffect(() => {
    if (!zoomedId) return;
    const onKey = (e) => {
      if (e.key === "Escape") setZoomedCard(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomedId]);

  const startDrag = (id, e) => {
    if (isMobileStack || zoomedId) return;
    if (e.target.closest("button, a")) return;
    e.preventDefault();
    const current = cards[id];
    const nextZ = ++dragState.current.zTop;
    dragState.current = {
      id,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      origX: current.x,
      origY: current.y,
      moved: 0,
      tilt: 0,
      zTop: nextZ,
    };
    setDraggingId(id);
    setCards((prev) => ({
      ...prev,
      [id]: { ...prev[id], z: nextZ },
    }));
  };

  useEffect(() => {
    const onMove = (e) => {
      const ds = dragState.current;
      if (!ds.id) return;
      const dx = e.clientX - ds.startX;
      const dy = e.clientY - ds.startY;
      const vx = e.clientX - ds.lastX;
      ds.lastX = e.clientX;
      ds.moved = Math.max(ds.moved, Math.hypot(dx, dy));
      ds.tilt = Math.max(-4.5, Math.min(4.5, vx * 0.25));

      setCards((prev) => ({
        ...prev,
        [ds.id]: {
          ...prev[ds.id],
          x: Math.max(-40, ds.origX + dx),
          y: Math.max(-20, ds.origY + dy),
          dragTilt: ds.tilt,
        },
      }));
    };

    const onUp = () => {
      const ds = dragState.current;
      if (!ds.id) return;
      const releasedId = ds.id;
      const wasClick = ds.moved < 5;
      ds.id = null;
      setDraggingId(null);
      setCards((prev) => ({
        ...prev,
        [releasedId]: { ...prev[releasedId], dragTilt: 0 },
      }));
      if (wasClick) {
        setZoomedCard((prev) => {
          if (prev?.id === releasedId) return null;
          const board = boardRef.current;
          const el = cardRefs.current.get(releasedId);
          const bw = board?.clientWidth || 1200;
          const bh = board?.clientHeight || 560;
          const cw = el?.offsetWidth || 380;
          const ch = el?.offsetHeight || 420;
          return {
            id: releasedId,
            x: Math.max(0, (bw - cw) * 0.5),
            y: Math.max(0, (bh - ch) * 0.35),
          };
        });
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  const resetDesk = () => {
    const board = boardRef.current;
    const bw = board ? board.clientWidth : 1260;
    setZoomedCard(null);
    setCards(computeBoardPositions(bw));
  };

  const getCardStyle = (id) => {
    if (isMobileStack) return undefined;
    const c = cards[id];
    if (zoomedCard && zoomedCard.id === id) {
      return {
        transform: `translate3d(${zoomedCard.x}px, ${zoomedCard.y}px, 0) scale(1.06) rotate(0deg)`,
        zIndex: 60,
      };
    }

    const isHover = hoveredId === id && !draggingId;
    const siblingYield = hoveredId && hoveredId !== id && !draggingId ? 0.985 : 1;
    const hoverScale = isHover ? 1.016 : siblingYield;
    const rot = c.r + (draggingId === id ? c.dragTilt || 0 : 0);

    return {
      transform: `translate3d(${c.x}px, ${c.y}px, 0) scale(${hoverScale}) rotate(${rot}deg)`,
      zIndex: c.z,
      transition: draggingId === id ? "none" : undefined,
    };
  };

  const activePillar = PROFILE.deckPillars[activePillarIdx] || PROFILE.deckPillars[0];

  return (
    <>
      <section className="ov3 container" aria-labelledby="about-heading">
        <div className="ov3__header">
          <div>
            <SectionLabel>About · Interactive Desk</SectionLabel>
            <h1 id="about-heading" className="ov3__title text-h2">
              <AnimatedLetters text={PROFILE.fullName} mode="tactile" strength={3} />
            </h1>
          </div>
          <div className="ov3__controls">
            {!isMobileStack && (
              <button type="button" className="ov3__reset text-mono-label" onClick={resetDesk}>
                <RollText text={zoomedId ? "Exit focus" : "Reset desk"} />
              </button>
            )}
            <Link to="/contact" className="btn btn--solid text-body-sm" data-cursor="CONNECT">
              <RollText text="Get in touch" />
              <ArrowRoll direction="right" />
            </Link>
          </div>
        </div>

        <div ref={boardRef} className={`ov3__board ${zoomedId ? "has-zoom" : ""}`}>
          {zoomedId && (
            <button
              type="button"
              className="ov3__scrim"
              aria-label="Exit card focus"
              onClick={() => setZoomedCard(null)}
            />
          )}

          {/* Card 1: Serrated Stamp Portrait Card */}
          <div className="ov3__slot" style={getCardStyle("stamp")}>
            <article
              ref={(el) => el && cardRefs.current.set("stamp", el)}
              className={`ov3__card stamp ${draggingId === "stamp" ? "is-dragging" : ""} ${zoomedId === "stamp" ? "is-zoomed" : ""}`}
              onPointerEnter={() => !isMobileStack && setHoveredId("stamp")}
              onPointerLeave={() => setHoveredId(null)}
              onPointerDown={(e) => startDrag("stamp", e)}
              data-cursor="DRAG · FOCUS"
            >
              <div className="stamp__perforations" aria-hidden="true" />
              <div className="stamp__top text-mono-label">
                <span>STAMP:: INDIA-26</span>
                <span>AI · 3D WEB</span>
              </div>

              <div className="stamp__frame">
                <img
                  src={kishorePortrait}
                  alt="Portrait of Nagaraju Kishore Varma"
                  className="stamp__portrait"
                  draggable={false}
                />
                <div className="stamp__postmark" aria-hidden="true">
                  KALASALINGAM
                  <br />
                  2024—2028
                </div>
                <div className="stamp__sig-wm" aria-hidden="true">
                  <SignatureMark label="" />
                </div>
              </div>

              <div className="stamp__bio">
                <h2 className="stamp__name text-h4">
                  <AnimatedLetters text={PROFILE.name} mode="tactile" strength={2} />
                </h2>
                <p className="stamp__role text-caption">{PROFILE.headline}</p>
                <p className="stamp__summary text-body-sm">{PROFILE.bioShort}</p>
              </div>

              <div className="stamp__actions">
                <button
                  type="button"
                  className="stamp__btn text-mono-label"
                  onClick={() => setOpenModal("record")}
                >
                  <RollText text="Experience" />
                </button>
                <button
                  type="button"
                  className="stamp__btn text-mono-label"
                  onClick={() => setOpenModal("skills")}
                >
                  <RollText text="Skills" />
                </button>
                <button
                  type="button"
                  className="stamp__btn text-mono-label"
                  onClick={() => setOpenModal("letter")}
                >
                  <RollText text="Read letter" />
                </button>
              </div>
            </article>
          </div>

          {/* Card 2: Telemetry Card */}
          <div className="ov3__slot" style={getCardStyle("telemetry")}>
            <article
              ref={(el) => el && cardRefs.current.set("telemetry", el)}
              className={`ov3__card telemetry ${draggingId === "telemetry" ? "is-dragging" : ""} ${zoomedId === "telemetry" ? "is-zoomed" : ""}`}
              onPointerEnter={() => !isMobileStack && setHoveredId("telemetry")}
              onPointerLeave={() => setHoveredId(null)}
              onPointerDown={(e) => startDrag("telemetry", e)}
              data-cursor="DRAG · FOCUS"
            >
              <div className="telemetry__tape" aria-hidden="true" />
              <div className="telemetry__head">
                <span className="text-mono-label u-muted">TELEMETRY:: LIVE</span>
                <span className="telemetry__pill text-mono-label">
                  <span className="telemetry__dot" aria-hidden="true" />
                  ACTIVE
                </span>
              </div>

              <dl className="telemetry__grid" style={{ margin: "0 0 var(--s-14)" }}>
                <div className="telemetry__cell">
                  <dt className="telemetry__k text-mono-label">Degree</dt>
                  <dd style={{ margin: 0 }} className="text-body-sm">B.Tech SPE</dd>
                </div>
                <div className="telemetry__cell">
                  <dt className="telemetry__k text-mono-label">Institution</dt>
                  <dd style={{ margin: 0 }} className="text-body-sm">KARE (24–28)</dd>
                </div>
                <div className="telemetry__cell">
                  <dt className="telemetry__k text-mono-label">Recent Role</dt>
                  <dd style={{ margin: 0 }} className="text-body-sm">LeadXpo AI</dd>
                </div>
                <div className="telemetry__cell">
                  <dt className="telemetry__k text-mono-label">Primary Build</dt>
                  <dd style={{ margin: 0 }} className="text-body-sm">FLOW RAG</dd>
                </div>
              </dl>

              <div>
                <span className="telemetry__k text-mono-label">SYSTEM CADENCE VISUALIZER</span>
                <div className="telemetry__matrix" aria-hidden="true">
                  {matrixLevels.map((lvl, idx) => (
                    <span key={idx} className="telemetry__sq" style={{ "--lvl": lvl }} />
                  ))}
                </div>
              </div>
            </article>
          </div>

          {/* Card 3: Engine / Interactive Console Deck */}
          <div className="ov3__slot" style={getCardStyle("console")}>
            <article
              ref={(el) => el && cardRefs.current.set("console", el)}
              className={`ov3__card console ${draggingId === "console" ? "is-dragging" : ""} ${zoomedId === "console" ? "is-zoomed" : ""}`}
              onPointerEnter={() => !isMobileStack && setHoveredId("console")}
              onPointerLeave={() => setHoveredId(null)}
              onPointerDown={(e) => startDrag("console", e)}
              data-cursor="DRAG · FOCUS"
            >
              <div className="console__head text-mono-label">
                <span>ENGINE:: ACTIVE</span>
                <span className="u-muted">{activePillar.stat}</span>
              </div>

              <div className="console__screen">
                <canvas ref={waveCanvasRef} className="console__wave" aria-hidden="true" />
                <h3 className="console__pillar-title text-h5">{activePillar.title}</h3>
                <p className="console__pillar-detail text-caption">{activePillar.sub}</p>
              </div>

              <div className="console__tabs" role="tablist" aria-label="Engineering pillars">
                {PROFILE.deckPillars.map((pillar, i) => (
                  <button
                    key={pillar.tag}
                    type="button"
                    role="tab"
                    aria-selected={i === activePillarIdx}
                    className="console__tab text-mono-label"
                    onClick={() => setActivePillarIdx(i)}
                  >
                    <RollText text={pillar.title} />
                  </button>
                ))}
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Native <dialog> for Experience / Skills / Letter */}
      <dialog
        ref={dialogRef}
        className="about-dialog"
        onClose={() => setOpenModal(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setOpenModal(null);
        }}
      >
        <div className="about-dialog__inner">
          <div className="about-dialog__head">
            <span className="text-mono-label">
              {openModal === "record" && "THE RECORD — EXPERIENCE & EDUCATION"}
              {openModal === "skills" && "ON FILE — TECHNICAL MATRIX"}
              {openModal === "letter" && "LETTER — KISHORE VARMA"}
            </span>
            <button
              type="button"
              className="closebox closebox--sm"
              onClick={() => setOpenModal(null)}
              aria-label="Close modal"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="about-dialog__body">
            {openModal === "record" && (
              <div>
                {PROFILE.experience.map((exp) => (
                  <div className="about-exp" key={`${exp.company}-${exp.role}`}>
                    <div className="about-exp__head">
                      <div>
                        <h3 className="text-h5" style={{ margin: 0 }}>{exp.role}</h3>
                        <p className="text-body-sm u-muted" style={{ margin: "2px 0 0" }}>{exp.company}</p>
                      </div>
                      <span className="chip text-mono-label">{exp.period}</span>
                    </div>
                    <p className="text-body-sm" style={{ margin: "var(--s-8) 0 0" }}>{exp.summary}</p>
                  </div>
                ))}

                <div className="about-exp">
                  <div className="about-exp__head">
                    <div>
                      <h3 className="text-h5" style={{ margin: 0 }}>{PROFILE.education.degree}</h3>
                      <p className="text-body-sm u-muted" style={{ margin: "2px 0 0" }}>
                        {PROFILE.education.institution}
                      </p>
                    </div>
                    <span className="chip text-mono-label">{PROFILE.education.period}</span>
                  </div>
                </div>
              </div>
            )}

            {openModal === "skills" && (
              <div className="about-skills">
                {PROFILE.skills.map((group) => (
                  <div className="about-skills__col" key={group.id}>
                    <h3 className="text-mono-label">{group.code} · {group.title}</h3>
                    <ul className="about-skills__list">
                      {group.items.map((item) => (
                        <li key={item} className="chip text-tag">{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {openModal === "letter" && (
              <div className="about-letter text-body">
                {PROFILE.letterParagraphs.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
                <div style={{ marginTop: "var(--s-20)", width: "13rem" }}>
                  <SignatureMark label={`${PROFILE.fullName} signature`} />
                </div>
              </div>
            )}
          </div>
        </div>
      </dialog>

      <Footer />
    </>
  );
}
