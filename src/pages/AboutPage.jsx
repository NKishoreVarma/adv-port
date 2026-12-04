import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PROFILE } from "../data/profile";
import { ArrowRoll, RollText, SectionLabel, SignatureMark } from "../components/Primitives";
import Footer from "../components/Footer";
import "../styles/about.scss";

const DEFAULT_CARDS = {
  stamp: { x: 20, y: 14, r: -1.4, z: 3 },
  telemetry: { x: 430, y: 8, r: 1.3, z: 2 },
  console: { x: 820, y: 24, r: -1.0, z: 4 },
};

function StampArtwork() {
  return (
    <svg viewBox="0 0 400 320" width="100%" height="100%" aria-label="Kishore Varma typographic seal">
      <defs>
        <pattern id="eng-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="400" height="320" fill="url(#eng-grid)" />
      <circle cx="200" cy="148" r="88" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="4 4" />
      <circle cx="200" cy="148" r="64" fill="none" stroke="#6aafa0" strokeOpacity="0.45" strokeWidth="1.5" />
      <text
        x="200"
        y="162"
        textAnchor="middle"
        fontFamily="Geist, system-ui, sans-serif"
        fontSize="58"
        fontWeight="600"
        letterSpacing="-3"
        fill="currentColor"
      >
        KV
      </text>
      <text
        x="200"
        y="194"
        textAnchor="middle"
        fontFamily="Geist Mono, monospace"
        fontSize="11"
        letterSpacing="2"
        fill="currentColor"
        fillOpacity="0.65"
      >
        AI · SYSTEMS · 3D WEB
      </text>
      <text
        x="24"
        y="296"
        fontFamily="Geist Mono, monospace"
        fontSize="10"
        fill="currentColor"
        fillOpacity="0.5"
      >
        {PROFILE.coords}
      </text>
      <text
        x="376"
        y="296"
        textAnchor="end"
        fontFamily="Geist Mono, monospace"
        fontSize="10"
        fill="#e06a4a"
      >
        SERIES 2026
      </text>
    </svg>
  );
}

export default function AboutPage() {
  const [cards, setCards] = useState(DEFAULT_CARDS);
  const [draggingId, setDraggingId] = useState(null);
  const [focusedId, setFocusedId] = useState("stamp");
  const [activePillarIdx, setActivePillarIdx] = useState(0);
  const [openModal, setOpenModal] = useState(null); // "record" | "skills" | "letter" | null
  const [isMobileStack, setIsMobileStack] = useState(false);

  const boardRef = useRef(null);
  const waveCanvasRef = useRef(null);
  const dialogRef = useRef(null);
  const dragState = useRef({ id: null, startX: 0, startY: 0, origX: 0, origY: 0, zTop: 10 });

  // Deterministic engineering cadence grid (7x14 visual cadence cells)
  const matrixLevels = useMemo(() => {
    const out = [];
    for (let i = 0; i < 56; i++) {
      const v = ((i * 37 + 13) % 5);
      out.push(v);
    }
    return out;
  }, []);

  useEffect(() => {
    const check = () => setIsMobileStack(window.innerWidth <= 960);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Desktop board layout responsiveness inside .ov3__board
  const computeBoardPositions = (bw) => {
    if (bw >= 1200) {
      return {
        stamp: { x: 20, y: 18, r: -1.4, z: 3 },
        telemetry: { x: Math.round(bw * 0.35), y: 8, r: 1.3, z: 2 },
        console: { x: Math.round(bw - 415), y: 36, r: -1.0, z: 4 },
      };
    }
    return {
      stamp: { x: 12, y: 14, r: -1.4, z: 3 },
      telemetry: { x: Math.max(390, bw - 375), y: 6, r: 1.3, z: 2 },
      console: { x: Math.max(380, bw - 410), y: 350, r: -1.0, z: 4 },
    };
  };

  useEffect(() => {
    const fitBoard = () => {
      const board = boardRef.current;
      if (!board || window.innerWidth <= 960) return;
      setCards(computeBoardPositions(board.clientWidth));
    };
    fitBoard();
    window.addEventListener("resize", fitBoard);
    return () => window.removeEventListener("resize", fitBoard);
  }, []);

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

      // Baseline reference rule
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

  // Modal dialog control via native <dialog>.showModal()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (openModal && !dialog.open) {
      dialog.showModal();
    } else if (!openModal && dialog.open) {
      dialog.close();
    }
  }, [openModal]);

  const startDrag = (id, e) => {
    if (isMobileStack) return;
    if (e.target.closest("button, a")) return;
    e.preventDefault();
    const current = cards[id];
    const nextZ = ++dragState.current.zTop;
    dragState.current = {
      id,
      startX: e.clientX,
      startY: e.clientY,
      origX: current.x,
      origY: current.y,
      zTop: nextZ,
    };
    setDraggingId(id);
    setFocusedId(id);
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
      setCards((prev) => ({
        ...prev,
        [ds.id]: {
          ...prev[ds.id],
          x: Math.max(-40, ds.origX + dx),
          y: Math.max(-20, ds.origY + dy),
        },
      }));
    };

    const onUp = () => {
      if (!dragState.current.id) return;
      dragState.current.id = null;
      setDraggingId(null);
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
    setCards(computeBoardPositions(bw));
  };

  const activePillar = PROFILE.deckPillars[activePillarIdx] || PROFILE.deckPillars[0];

  return (
    <>
      <section className="ov3 container" aria-labelledby="about-heading">
        <div className="ov3__header">
          <div>
            <SectionLabel>About · Interactive Desk</SectionLabel>
            <h1 id="about-heading" className="ov3__title text-h2">
              {PROFILE.fullName}
            </h1>
          </div>
          <div className="ov3__controls">
            {!isMobileStack && (
              <button type="button" className="ov3__reset text-mono-label" onClick={resetDesk}>
                Reset desk
              </button>
            )}
            <Link to="/contact" className="btn btn--solid text-body-sm" data-cursor="CONNECT">
              <RollText text="Get in touch" />
              <ArrowRoll direction="right" />
            </Link>
          </div>
        </div>

        <div ref={boardRef} className="ov3__board">
          {/* Card 1: Stamp Portrait + Dialogs */}
          <article
            className={`ov3__card stamp ${draggingId === "stamp" ? "is-dragging" : ""} ${focusedId === "stamp" ? "is-focused" : ""}`}
            style={{
              transform: isMobileStack
                ? undefined
                : `translate3d(${cards.stamp.x}px, ${cards.stamp.y}px, 0) rotate(${cards.stamp.r}deg)`,
              zIndex: cards.stamp.z,
            }}
            onPointerDown={(e) => startDrag("stamp", e)}
            data-cursor="DRAG"
          >
            <div className="stamp__top text-mono-label">
              <span>STAMP:: 001</span>
              <span>INDIA</span>
            </div>

            <div className="stamp__frame">
              <StampArtwork />
              <div className="stamp__postmark" aria-hidden="true">
                KALASALINGAM
                <br />
                2024—2028
              </div>
            </div>

            <div className="stamp__bio">
              <h2 className="stamp__name text-h4">{PROFILE.name}</h2>
              <p className="stamp__role text-caption">{PROFILE.headline}</p>
              <p className="stamp__summary text-body-sm">{PROFILE.bioShort}</p>
            </div>

            <div className="stamp__actions">
              <button type="button" className="stamp__btn text-mono-label" onClick={() => setOpenModal("record")}>
                The record
              </button>
              <button type="button" className="stamp__btn text-mono-label" onClick={() => setOpenModal("skills")}>
                On file
              </button>
              <button type="button" className="stamp__btn text-mono-label" onClick={() => setOpenModal("letter")}>
                Read letter
              </button>
            </div>
          </article>

          {/* Card 2: Telemetry Card */}
          <article
            className={`ov3__card telemetry ${draggingId === "telemetry" ? "is-dragging" : ""} ${focusedId === "telemetry" ? "is-focused" : ""}`}
            style={{
              transform: isMobileStack
                ? undefined
                : `translate3d(${cards.telemetry.x}px, ${cards.telemetry.y}px, 0) rotate(${cards.telemetry.r}deg)`,
              zIndex: cards.telemetry.z,
            }}
            onPointerDown={(e) => startDrag("telemetry", e)}
            data-cursor="DRAG"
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

          {/* Card 3: Engine / Interactive Console Deck */}
          <article
            className={`ov3__card console ${draggingId === "console" ? "is-dragging" : ""} ${focusedId === "console" ? "is-focused" : ""}`}
            style={{
              transform: isMobileStack
                ? undefined
                : `translate3d(${cards.console.x}px, ${cards.console.y}px, 0) rotate(${cards.console.r}deg)`,
              zIndex: cards.console.z,
            }}
            onPointerDown={(e) => startDrag("console", e)}
            data-cursor="DRAG · INSPECT"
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
                  {pillar.title}
                </button>
              ))}
            </div>
          </article>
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
