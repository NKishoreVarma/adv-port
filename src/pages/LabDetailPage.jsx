import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import * as THREE from "three";
import { getLabBySlug, LAB_EXPERIMENTS } from "../data/lab";
import { PROJECTS } from "../data/projects";
import { RollText, SectionLabel } from "../components/Primitives";
import AnimatedLetters from "../components/AnimatedLetters";
import "../styles/lab.scss";

function DialPlayground({ intensity }) {
  const stations = useMemo(
    () => [
      { title: "FLOW RAG", tag: "pgvector · HNSW", detail: "Citation-grounded enterprise retrieval & tenant isolation." },
      { title: "ASC-007", tag: "PyTorch · CPU", detail: "Activation-gated sparse MLP layers benchmarked end to end." },
      { title: "Way4Track", tag: "AIS-140 · Fleet", detail: "High-throughput GPS telemetry & intelligent fleet diagnostics." },
      { title: "Veil Shader", tag: "WebGL2 · GSAP", detail: "Torn-paper fiber transition synced to halftone reveal curves." },
      { title: "Two-Wheel Press", tag: "Three.js · Dies", detail: "Tactile 3D beveled cards driven by rotary spring detents." },
      { title: "Lanyard Physics", tag: "Verlet · 120Hz", detail: "6-node rigid badge and 56-segment Catmull-Rom woven ribbon." },
      { title: "Prism Aura", tag: "Ping-Pong FBO", detail: "Fluid pointer wake & 4-point diffraction starfield shader." },
      { title: "Kishore Varma", tag: "India · IST", detail: "AI Engineer, Full-Stack & Creative 3D Web Developer." },
    ],
    []
  );

  const [offset, setOffset] = useState(0);
  const [target, setTarget] = useState(0);
  const offsetRef = useRef(0);
  const targetRef = useRef(0);
  const dragRef = useRef({ active: false, startY: 0, startTarget: 0 });
  const audioRef = useRef(null);
  const lastStepRef = useRef(0);

  const playDetentClick = (speed = 1) => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioRef.current) audioRef.current = new AC();
      const ctx = audioRef.current;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(Math.min(720, 260 + Math.abs(speed) * 180), ctx.currentTime);
      gain.gain.setValueAtTime(0.035, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.038);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.04);
    } catch {
      // Audio blocked prior to user gesture
    }
  };

  useEffect(() => {
    targetRef.current = target;
  }, [target]);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const prev = offsetRef.current;
      const next = prev + (targetRef.current - prev) * 0.14;
      offsetRef.current = next;
      setOffset(next);
      const step = Math.round(next);
      if (step !== lastStepRef.current) {
        const spd = Math.abs(targetRef.current - next);
        lastStepRef.current = step;
        if (spd > 0.08) playDetentClick(spd);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onKey = (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        setTarget((t) => Math.round(t) - 1);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        setTarget((t) => Math.round(t) + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const count = stations.length;
  const activeIdx = ((Math.round(-offset) % count) + count) % count;
  const activeStation = stations[activeIdx];
  const radius = 340 + (intensity - 50) * 1.4;

  const slots = [];
  for (let k = -5; k <= 5; k++) {
    const idx = (((Math.round(-offset) + k) % count) + count) % count;
    const delta = k - (-offset - Math.round(-offset));
    slots.push({ k, delta, st: stations[idx] });
  }

  return (
    <div
      className="labd-dial"
      onPointerDown={(e) => {
        if (e.target.closest("button")) return;
        dragRef.current = { active: true, startY: e.clientY, startTarget: targetRef.current };
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        setTarget(dragRef.current.startTarget + (e.clientY - dragRef.current.startY) * 0.011);
      }}
      onPointerUp={() => {
        if (!dragRef.current.active) return;
        dragRef.current.active = false;
        setTarget((t) => Math.round(t));
      }}
      onWheel={(e) => {
        if (Math.abs(e.deltaY) < 2) return;
        e.preventDefault();
        setTarget((t) => t - e.deltaY * 0.0045);
      }}
      data-cursor="SPIN DIAL · ↑↓"
    >
      <div className="labd-dial__axis" aria-hidden="true" />
      {slots.map(({ k, delta, st }) => {
        const ang = delta * 0.21;
        const y = Math.sin(ang) * radius * 1.08;
        const x = 44 + (Math.cos(ang) - 1) * 260;
        const active = Math.abs(delta) < 0.42;
        return (
          <button
            key={`${k}-${st.title}`}
            type="button"
            className={`labd-dial__item ${active ? "is-active" : ""}`}
            style={{
              background: "transparent",
              border: 0,
              textAlign: "left",
              transform: `translate3d(${x}px, calc(${y}px - 50%), 0) rotate(${(ang * 180) / Math.PI}deg)`,
              opacity: Math.max(0.14, 1 - Math.abs(delta) * 0.23),
            }}
            onClick={() => setTarget((t) => Math.round(t) - k)}
          >
            <span className="labd__dial-idx text-mono-label" style={{ opacity: 0.55 }}>
              0{((activeIdx + k) % count + count) % count + 1}
            </span>
            <span className="labd-dial__title">{st.title}</span>
          </button>
        );
      })}

      <div className="labd-dial__card">
        <span className="chip text-mono-label">{activeStation.tag}</span>
        <h2 className="text-h4" style={{ margin: "var(--s-10) 0 var(--s-6)" }}>
          {activeStation.title}
        </h2>
        <p className="text-caption u-muted" style={{ margin: 0 }}>
          {activeStation.detail}
        </p>
      </div>
    </div>
  );
}

function DynamicScrollbarPlayground() {
  const scrollerRef = useRef(null);
  const [ratio, setRatio] = useState(0);

  const sections = PROJECTS.map((p, i) => ({
    num: `0${i + 1}`,
    title: p.name,
    role: p.role,
    summary: p.summary,
  }));

  const onScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = Math.max(1, el.scrollHeight - el.clientHeight);
    setRatio(el.scrollTop / max);
  };

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <div ref={scrollerRef} className="labd-scroll" onScroll={onScroll} data-lenis-prevent="">
        <p className="text-mono-label u-muted" style={{ marginBottom: "var(--s-20)" }}>
          SCROLL OR DRAG CAPSULE RAIL · {Math.round(ratio * 100)}%
        </p>
        {sections.map((s) => (
          <article
            key={s.num}
            style={{
              padding: "var(--s-28) 0",
              borderBottom: "1px solid var(--line)",
              maxWidth: "38rem",
            }}
          >
            <span className="text-mono-label" style={{ color: "var(--accent-mint)" }}>
              CHAPTER {s.num} · {s.role}
            </span>
            <h2 className="text-h3" style={{ margin: "var(--s-6) 0 var(--s-8)" }}>
              {s.title}
            </h2>
            <p className="text-body u-muted" style={{ margin: 0 }}>
              {s.summary}
            </p>
          </article>
        ))}
      </div>

      <div
        className="labd-scroll__rail"
        onPointerDown={(e) => {
          const el = scrollerRef.current;
          const rect = e.currentTarget.getBoundingClientRect();
          const jump = (clientY) => {
            if (!el) return;
            const r = Math.max(0, Math.min(1, (clientY - rect.top - 12) / (rect.height - 24)));
            el.scrollTop = r * (el.scrollHeight - el.clientHeight);
          };
          jump(e.clientY);
          const onMove = (ev) => jump(ev.clientY);
          const onUp = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
          };
          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
        }}
        data-cursor="SCRUB"
      >
        <div className="labd-scroll__thumb" style={{ top: `${10 + ratio * 124}px` }} />
      </div>
    </div>
  );
}

function ThreeBeaconScene({ intensity }) {
  const canvasRef = useRef(null);
  const dragRef = useRef({ down: false, rx: 0.25, ry: 0.6, vx: 0, vy: 0.004, lx: 0, ly: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
    camera.position.set(0, 0.9, 6.2);

    const group = new THREE.Group();
    scene.add(group);

    // Architectural wireframe lattice beacon inspired by Carter ThreeJs Scene
    const wireMat = new THREE.LineBasicMaterial({ color: 0xe6e8ec, transparent: true, opacity: 0.68 });
    const dimMat = new THREE.LineBasicMaterial({ color: 0x7a8088, transparent: true, opacity: 0.25 });

    const tower = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.45, 3.2, 0.45, 1, 10, 1)), wireMat);
    group.add(tower);

    const arm = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.9, 0.22, 0.24, 6, 1, 1)), wireMat);
    arm.position.set(0.75, 1.45, 0);
    group.add(arm);

    const lantern = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.32, 0)), wireMat);
    lantern.position.set(1.52, 0.98, 0);
    group.add(lantern);

    const grid = new THREE.GridHelper(7, 16, 0x8ea8c3, 0x3a3e44);
    grid.position.y = -1.6;
    grid.material = dimMat;
    group.add(grid);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    bulb.position.copy(lantern.position);
    group.add(bulb);

    const resize = () => {
      const r = canvas.parentElement?.getBoundingClientRect();
      if (!r) return;
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width / Math.max(1, r.height);
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const render = () => {
      const d = dragRef.current;
      if (!d.down) {
        d.ry += d.vy * (0.5 + intensity / 100);
        d.vx *= 0.94;
        d.vy = d.vy * 0.98 + 0.003 * 0.02;
      }
      group.rotation.y = d.ry;
      group.rotation.x = d.rx;
      lantern.rotation.y += 0.01;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      renderer.dispose();
    };
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      className="labd__canvas"
      onPointerDown={(e) => {
        dragRef.current.down = true;
        dragRef.current.lx = e.clientX;
        dragRef.current.ly = e.clientY;
      }}
      onPointerMove={(e) => {
        const d = dragRef.current;
        if (!d.down) return;
        d.ry += (e.clientX - d.lx) * 0.009;
        d.rx = Math.max(-0.5, Math.min(0.8, d.rx + (e.clientY - d.ly) * 0.006));
        d.lx = e.clientX;
        d.ly = e.clientY;
      }}
      onPointerUp={() => {
        dragRef.current.down = false;
      }}
      data-cursor="ORBIT 3D"
    />
  );
}

export default function LabDetailPage() {
  const { slug } = useParams();
  const exp = getLabBySlug(slug) || LAB_EXPERIMENTS[0];
  const idx = Math.max(0, LAB_EXPERIMENTS.findIndex((x) => x.slug === exp.slug));
  const prevExp = LAB_EXPERIMENTS[(idx - 1 + LAB_EXPERIMENTS.length) % LAB_EXPERIMENTS.length];
  const nextExp = LAB_EXPERIMENTS[(idx + 1) % LAB_EXPERIMENTS.length];

  const [docsOpen, setDocsOpen] = useState(false);
  const [docsTab, setDocsTab] = useState("notes"); // "notes" | "controls" | "stack"
  const [intensity, setIntensity] = useState(65);
  const [speed, setSpeed] = useState(55);
  const [paused, setPaused] = useState(false);

  const canvasRef = useRef(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5, active: false, pulseAt: -10 });

  // Interactive 2D/Shader canvas experiments for remaining slugs
  useEffect(() => {
    if (["tactile-dial", "dynamic-scrollbar", "threejs-scene"].includes(exp.slug)) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let raf = 0;
    let time = 0;

    const particles = Array.from({ length: 64 }, (_, i) => ({
      x: (i * 0.618033) % 1,
      y: (i * 0.381966) % 1,
      vx: 0,
      vy: 0,
    }));

    const peerTrails = [
      { label: "soft otter", bg: "#5b6ee1", pts: [], phase: 0.2 },
      { label: "quiet lynx", bg: "#d99b38", pts: [], phase: 2.1 },
      { label: "space hare", bg: "#9e98e6", pts: [], phase: 4.3 },
    ];

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = (canvas.width = Math.max(1, canvas.clientWidth) * dpr);
      const h = (canvas.height = Math.max(1, canvas.clientHeight) * dpr);
      if (!paused) time += 0.016 * (0.35 + speed / 65);

      ctx.clearRect(0, 0, w, h);

      const cs = getComputedStyle(document.documentElement);
      const ink = cs.getPropertyValue("--ink").trim() || "#f7f7f7";
      const mint = cs.getPropertyValue("--accent-mint").trim() || "#6aafa0";
      const coral = cs.getPropertyValue("--accent-coral").trim() || "#e06a4a";

      const px = pointerRef.current.x * w;
      const py = pointerRef.current.y * h;
      const k = intensity / 100;

      if (exp.slug === "live-cursors") {
        peerTrails.forEach((peer, pi) => {
          const cx = w * 0.5 + Math.cos(time * 0.65 + peer.phase) * w * 0.28;
          const cy = h * 0.5 + Math.sin(time * 0.9 + peer.phase * 1.3) * h * 0.24;
          const dx = cx - px;
          const dy = cy - py;
          const repel = pointerRef.current.active && Math.hypot(dx, dy) < 180 * dpr ? 90 * dpr : 0;
          const ang = Math.atan2(dy, dx);
          const x = cx + Math.cos(ang) * repel;
          const y = cy + Math.sin(ang) * repel;

          peer.pts.push({ x, y });
          if (peer.pts.length > 26) peer.pts.shift();

          ctx.strokeStyle = "rgba(255,255,255,0.24)";
          ctx.lineWidth = 1.6 * dpr;
          ctx.setLineDash([5 * dpr, 5 * dpr]);
          ctx.beginPath();
          peer.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = peer.bg;
          ctx.beginPath();
          ctx.roundRect(x + 8 * dpr, y - 12 * dpr, 118 * dpr, 28 * dpr, 14 * dpr);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `600 ${12 * dpr}px ui-monospace, monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(peer.label, x + 67 * dpr, y + 2 * dpr);
          void pi;
        });
      } else if (exp.slug === "paper-posters") {
        const posters = [
          { offset: -1.1, bg: "#d9342b", num: "05", fg: "#ffffff" },
          { offset: 0, bg: "#18191d", num: "06", fg: "#2ef266" },
          { offset: 1.1, bg: "#c92b24", num: "07", fg: "#ffffff" },
        ];
        posters.forEach((p, idx) => {
          const tilt = (pointerRef.current.x - 0.5) * 0.28 + Math.sin(time + idx) * 0.04;
          const pw = Math.min(w * 0.24, 240 * dpr);
          const ph = pw * 1.38;
          const cx = w * 0.5 + p.offset * (pw + 26 * dpr);
          const cy = h * 0.5 + (pointerRef.current.y - 0.5) * 45 * dpr * (idx - 1);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(-0.14 + tilt * k);
          ctx.shadowColor = "rgba(0,0,0,0.55)";
          ctx.shadowBlur = 24 * dpr;
          ctx.fillStyle = p.bg;
          ctx.beginPath();
          ctx.roundRect(-pw * 0.5, -ph * 0.5, pw, ph, 10 * dpr);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = p.fg;
          ctx.font = `700 ${Math.round(pw * 0.48)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(p.num, 0, 0);
          ctx.restore();
        });
      } else if (exp.slug === "pocket-pal") {
        // Interactive tiltable Cyber-Deck Chassis with live telemetry trace
        const tiltX = (pointerRef.current.x - 0.5) * 40 * dpr;
        const tiltY = (pointerRef.current.y - 0.5) * 28 * dpr;
        const cw = Math.min(w * 0.34, 300 * dpr);
        const ch = cw * 1.35;
        ctx.save();
        ctx.translate(w * 0.5 + tiltX, h * 0.5 + tiltY);
        ctx.rotate((pointerRef.current.x - 0.5) * 0.14);
        ctx.shadowColor = "rgba(0,0,0,0.6)";
        ctx.shadowBlur = 32 * dpr;
        ctx.fillStyle = "#1c1f24";
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 2 * dpr;
        ctx.beginPath();
        ctx.roundRect(-cw * 0.5, -ch * 0.5, cw, ch, 20 * dpr);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // LCD Display
        const sw = cw * 0.82;
        const sh = ch * 0.44;
        ctx.fillStyle = "#dcd9ce";
        ctx.beginPath();
        ctx.roundRect(-sw * 0.5, -ch * 0.42, sw, sh, 10 * dpr);
        ctx.fill();

        // Live oscilloscope wave inside LCD
        ctx.strokeStyle = "#1a1d1f";
        ctx.lineWidth = 2 * dpr;
        ctx.beginPath();
        for (let x = -sw * 0.44; x <= sw * 0.44; x += 4 * dpr) {
          const y = -ch * 0.2 + Math.sin(x * 0.05 + time * 4) * 18 * dpr * k;
          if (x === -sw * 0.44) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Tactile arcade keys
        const padY = ch * 0.24;
        [[0, -34], [-34, 0], [34, 0], [0, 34]].forEach(([bx, by]) => {
          ctx.fillStyle = "#f2f2ef";
          ctx.beginPath();
          ctx.arc(bx * dpr, padY + by * dpr, 13 * dpr, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      } else if (exp.slug === "rotating-gallery") {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const tones = ["#b33939", "#3c6382", "#78e08f", "#e58e26", "#f8efba", "#d1ccc0", "#6a89cc", "#b71540", "#38ada9", "#f6b93b"];
        const rad = Math.min(w, h) * 0.29;
        tones.forEach((tone, i) => {
          const ang = (i / tones.length) * Math.PI * 2 + time * 0.45 * (pointerRef.current.active ? 0.35 : 1);
          const rx = cx + Math.cos(ang) * rad;
          const ry = cy + Math.sin(ang) * rad;
          ctx.save();
          ctx.translate(rx, ry);
          ctx.rotate(ang + Math.PI * 0.5);
          ctx.fillStyle = tone;
          ctx.strokeStyle = "rgba(255,255,255,0.28)";
          ctx.lineWidth = 2 * dpr;
          ctx.beginPath();
          ctx.roundRect(-28 * dpr, -36 * dpr, 56 * dpr, 72 * dpr, 6 * dpr);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });
      } else if (exp.slug === "agent-graph") {
        const labels = ["PLANNER", "RAG INDEX", "TOOL EXEC", "MCP HOST", "VERIFIER"];
        const cx = w * 0.5;
        const cy = h * 0.5;
        const rx = w * 0.31;
        const ry = h * 0.27;
        const pts = labels.map((label, i) => {
          const a = (i / labels.length) * Math.PI * 2 - Math.PI * 0.5;
          return { label, x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry };
        });
        const pulse = (time * 0.85) % labels.length;
        const activeFrom = Math.floor(pulse);
        const activeTo = (activeFrom + 1) % labels.length;
        const frac = pulse - activeFrom;

        pts.forEach((p, i) =>
          pts.forEach((q, j) => {
            if (j <= i) return;
            const hot = (i === activeFrom && j === activeTo) || (j === activeFrom && i === activeTo);
            ctx.strokeStyle = hot ? mint : "rgba(255,255,255,0.22)";
            ctx.lineWidth = (hot ? 2.6 : 1) * dpr;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          })
        );

        const a = pts[activeFrom];
        const b = pts[activeTo];
        ctx.fillStyle = coral;
        ctx.beginPath();
        ctx.arc(a.x + (b.x - a.x) * frac, a.y + (b.y - a.y) * frac, 6.5 * dpr, 0, Math.PI * 2);
        ctx.fill();

        pts.forEach((p, i) => {
          const isHot = i === activeFrom || i === activeTo;
          ctx.fillStyle = isHot ? mint : "#181a1f";
          ctx.strokeStyle = isHot ? mint : "#e2e5ea";
          ctx.lineWidth = 2 * dpr;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 17 * dpr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#f7f7f7";
          ctx.font = `600 ${11 * dpr}px ui-monospace, monospace`;
          ctx.textAlign = "center";
          ctx.fillText(p.label, p.x, p.y + 32 * dpr);
        });
      } else if (exp.slug === "neural-gate") {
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
          coords[l].forEach((a) =>
            coords[l + 1].forEach((b) => {
              const both = a.active && b.active;
              ctx.strokeStyle = both ? mint : "rgba(255,255,255,0.12)";
              ctx.lineWidth = (both ? 2 : 1) * dpr;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            })
          );
        }
        coords.flat().forEach((n) => {
          ctx.fillStyle = n.active ? mint : "#50545b";
          ctx.beginPath();
          ctx.arc(n.x, n.y, (n.active ? 8 : 4.5) * dpr, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (exp.slug === "kinetic-type") {
        const letters = [..."KISHORE::SYSTEMS"];
        const startX = w * 0.1;
        const stepX = (w * 0.8) / Math.max(1, letters.length - 1);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        letters.forEach((ch, idx) => {
          const gx = startX + idx * stepX;
          const dist = Math.hypot(gx - px, h * 0.5 - py);
          const pull = pointerRef.current.active ? Math.max(0, 1 - dist / (180 * dpr)) : 0;
          const wave = Math.sin(time * 2.2 + idx * 0.45) * 16 * dpr * k;
          ctx.fillStyle = pull > 0.2 ? coral : ink;
          ctx.font = `600 ${Math.round((34 + pull * 24) * dpr)}px sans-serif`;
          ctx.fillText(ch, gx, h * 0.5 + wave - pull * 48 * dpr);
        });
      } else {
        // Vector Field orbital gravity + HNSW attraction particles
        const cx = pointerRef.current.active ? px : w * 0.5;
        const cy = pointerRef.current.active ? py : h * 0.5;
        particles.forEach((p, idx) => {
          const x = p.x * w;
          const y = p.y * h;
          const dx = cx - x;
          const dy = cy - y;
          const dist = Math.hypot(dx, dy) + 1;
          const swirlAngle = Math.atan2(dy, dx) + Math.PI * 0.42;
          const pull = Math.min(2.2, (140 * dpr) / dist) * k;
          p.vx = (p.vx + Math.cos(swirlAngle) * pull * 0.35 + (dx / dist) * 0.12) * 0.92;
          p.vy = (p.vy + Math.sin(swirlAngle) * pull * 0.35 + (dy / dist) * 0.12) * 0.92;
          p.x = ((x + p.vx + w) % w) / w;
          p.y = ((y + p.vy + h) % h) / h;

          ctx.fillStyle = idx % 3 === 0 ? mint : "#d8dce6";
          ctx.globalAlpha = 0.5 + 0.45 * Math.min(1, pull);
          ctx.beginPath();
          ctx.arc(p.x * w, p.y * h, (2.2 + pull) * dpr, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [exp.slug, intensity, speed, paused]);

  return (
    <div className={`labd ${docsOpen ? "is-docs" : ""}`} data-lab-detail="" data-experiment={exp.slug}>
      <h1 className="u-sr-only">{exp.name}, a Lab experiment</h1>

      {/* Collapsible Docs Toggle Button */}
      <button
        type="button"
        className="labd__toggle"
        aria-expanded={docsOpen}
        aria-label={docsOpen ? "Close documentation" : "Open documentation"}
        onClick={() => setDocsOpen((o) => !o)}
        data-cursor="DOCS"
      >
        {docsOpen ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="m6.25 6.25 11.5 11.5m0-11.5-11.5 11.5" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 7v14m-9-3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
          </svg>
        )}
      </button>

      {/* Collapsible Editorial Documentation Sidebar */}
      <aside className="labd__docs" aria-label={`${exp.name} documentation`}>
        <div className="labd__docs-head">
          <div className="labd__tabs" role="group" aria-label="Docs view">
            {["notes", "controls", "stack"].map((t) => (
              <button
                key={t}
                type="button"
                className="labd__tab text-mono-label"
                aria-pressed={docsTab === t}
                onClick={() => setDocsTab(t)}
              >
                {t.toUpperCase()}
              </button>
            ))}
          </div>
          <span className="chip text-mono-label">{exp.tag}</span>
        </div>

        <div className="labd__docs-body" data-lenis-prevent="">
          {docsTab === "notes" && (
            <>
              <SectionLabel size="sm">Experiment N°{String(idx + 1).padStart(2, "0")}</SectionLabel>
              <h2 className="text-h3" style={{ margin: "var(--s-6) 0 var(--s-10)" }}>
                <AnimatedLetters text={exp.name} mode="tactile" strength={2.4} />
              </h2>
              <p className="text-lead u-muted" style={{ margin: "0 0 var(--s-16)" }}>
                {exp.summary}
              </p>
              <p className="text-body-sm u-muted" style={{ margin: 0 }}>
                {exp.description}
              </p>
            </>
          )}

          {docsTab === "controls" && (
            <>
              <SectionLabel size="sm">Parameters</SectionLabel>
              <div style={{ marginTop: "var(--s-14)" }}>
                <label className="text-mono-label" style={{ display: "block", marginBottom: "6px" }}>
                  INTENSITY :: {intensity}%
                </label>
                <input
                  type="range"
                  min={15}
                  max={100}
                  value={intensity}
                  onChange={(e) => setIntensity(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "var(--accent-mint)" }}
                />
              </div>
              <div style={{ marginTop: "var(--s-14)" }}>
                <label className="text-mono-label" style={{ display: "block", marginBottom: "6px" }}>
                  TIME SCALE :: {speed}%
                </label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "var(--accent-mint)" }}
                />
              </div>
              <ul style={{ margin: "var(--s-18) 0 0", paddingLeft: "1.1rem", color: "var(--ink-muted)" }} className="text-body-sm">
                {(exp.controls || []).map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </>
          )}

          {docsTab === "stack" && (
            <>
              <SectionLabel size="sm">Runtime Stack</SectionLabel>
              <p className="text-body-sm u-muted" style={{ marginTop: "var(--s-10)" }}>
                Built with Three.js WebGL2 shaders, GSAP ticker synchronization, custom Canvas 2D compositors, and pointer-velocity physics.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "var(--s-12)" }}>
                <span className="chip text-mono-label">{exp.tag}</span>
                <span className="chip text-mono-label">{exp.badge}</span>
                <span className="chip text-mono-label">{exp.year}</span>
              </div>
            </>
          )}
        </div>
      </aside>

      {/* Full-Viewport Interactive Stage */}
      <div className="labd__stage">
        <div className="labd__top-meta text-mono-label">
          <span>N°{String(idx + 1).padStart(2, "0")} / {String(LAB_EXPERIMENTS.length).padStart(2, "0")}</span>
          <span>·</span>
          <span>{exp.name.toUpperCase()}</span>
          <span className="chip">{exp.badge}</span>
        </div>

        <div className="labd__viewport">
          {exp.slug === "tactile-dial" ? (
            <DialPlayground intensity={intensity} />
          ) : exp.slug === "dynamic-scrollbar" ? (
            <DynamicScrollbarPlayground />
          ) : exp.slug === "threejs-scene" ? (
            <ThreeBeaconScene intensity={intensity} />
          ) : (
            <canvas
              ref={canvasRef}
              className="labd__canvas"
              onPointerMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                pointerRef.current.x = (e.clientX - r.left) / r.width;
                pointerRef.current.y = (e.clientY - r.top) / r.height;
                pointerRef.current.active = true;
              }}
              onPointerLeave={() => {
                pointerRef.current.active = false;
              }}
              data-cursor="INTERACT"
            />
          )}
        </div>

        {/* Bottom Floating Stage Bar */}
        <div className="labd__bottom">
          <div className="labd__pillbar">
            <Link to={`/lab/${prevExp.slug}`} className="labd__pillbtn text-mono-label">
              ← {prevExp.name}
            </Link>
            <Link to="/lab" className="labd__pillbtn text-mono-label">
              <RollText text="Index" />
            </Link>
            <Link to={`/lab/${nextExp.slug}`} className="labd__pillbtn text-mono-label">
              {nextExp.name} →
            </Link>
          </div>

          <div className="labd__pillbar">
            <input
              type="range"
              aria-label="Simulation intensity"
              min={15}
              max={100}
              value={intensity}
              onChange={(e) => setIntensity(Number(e.target.value))}
              className="labd__range"
            />
            <button
              type="button"
              className="labd__pillbtn text-mono-label"
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? "RESUME" : "PAUSE"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
