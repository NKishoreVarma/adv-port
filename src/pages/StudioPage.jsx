import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as THREE from "three";
import { PROFILE } from "../data/profile";
import { ArrowRoll, RollText, SectionLabel } from "../components/Primitives";
import AnimatedLetters from "../components/AnimatedLetters";
import Footer from "../components/Footer";
import "../styles/studio.scss";

function createPassTexture() {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 1024;
  const ctx = c.getContext("2d");

  // Crisp light archival cardstock inner card (matching Carter Studio Pass face inside matte case)
  ctx.fillStyle = "#e5e4e0";
  ctx.fillRect(0, 0, 768, 1024);

  // Header metadata
  ctx.fillStyle = "rgba(24,24,25,0.62)";
  ctx.font = "600 22px monospace";
  ctx.fillText("STUDIO PASS", 54, 72);
  ctx.textAlign = "right";
  ctx.fillText("2026", 714, 72);
  ctx.textAlign = "left";

  // Centered emblem tile (dark beveled square with KV accent mark)
  const tileSize = 236;
  const tx = (768 - tileSize) / 2;
  const ty = 260;
  ctx.fillStyle = "#171718";
  ctx.beginPath();
  ctx.roundRect(tx, ty, tileSize, tileSize, 38);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 4;
  ctx.stroke();

  // KV emblem + coral accent bar inside tile
  ctx.fillStyle = "#e06a4a";
  ctx.fillRect(tx + 56, ty + 62, 26, 110);
  ctx.fillStyle = "#f7f7f7";
  ctx.font = "700 108px sans-serif";
  ctx.fillText("KV", tx + 88, ty + 158);

  // Identity lower block
  ctx.fillStyle = "#161617";
  ctx.font = "600 54px sans-serif";
  ctx.fillText(PROFILE.name, 54, 742);
  ctx.fillStyle = "rgba(24,24,25,0.65)";
  ctx.font = "400 28px sans-serif";
  ctx.fillText("AI Engineer & Creative 3D Developer", 54, 788);

  // Hairline rule
  ctx.strokeStyle = "rgba(24,24,25,0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(54, 868);
  ctx.lineTo(714, 868);
  ctx.stroke();

  // Footer details
  ctx.fillStyle = "rgba(24,24,25,0.65)";
  ctx.font = "500 20px monospace";
  ctx.fillText("FLOW · SYSTEMS · WEBGL", 54, 932);
  ctx.textAlign = "right";
  ctx.fillText("INDIA · IST", 714, 932);
  ctx.textAlign = "left";

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const CAPABILITIES = [
  { name: "AI & RAG Systems", detail: "pgvector HNSW retrieval, citation grounding, multi-agent orchestration", tag: "Core" },
  { name: "Backend & Data Pipelines", detail: "PostgreSQL, Prisma, Redis, BullMQ, telemetry ingestion & APIs", tag: "Production" },
  { name: "Full-Stack Product Apps", detail: "React, TypeScript, Next.js, real-time dashboards & auth workflows", tag: "Web / Electron" },
  { name: "Interactive 3D & Motion", detail: "Three.js, GLSL shaders, GSAP choreography, Lenis tactile surfaces", tag: "WebGL" },
];

export default function StudioPage({ theme }) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(Boolean(mq.matches));
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 24);
    camera.position.set(0, -0.25, 4.6);

    const amb = new THREE.AmbientLight(0xffffff, 1.45);
    scene.add(amb);
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(2.4, 3.2, 4.5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xaad0c8, 0.9);
    rim.position.set(-2.5, -1.2, 2.0);
    scene.add(rim);

    // Subtle shimmering halftone dust behind badge (signature Studio effect)
    const dotCount = 260;
    const dotPos = new Float32Array(dotCount * 3);
    for (let i = 0; i < dotCount; i++) {
      dotPos[i * 3] = (Math.random() - 0.5) * 4.2;
      dotPos[i * 3 + 1] = (Math.random() - 0.5) * 3.4 - 0.2;
      dotPos[i * 3 + 2] = -0.7 - Math.random() * 1.4;
    }
    const dotGeom = new THREE.BufferGeometry();
    dotGeom.setAttribute("position", new THREE.BufferAttribute(dotPos, 3));
    const dotMat = new THREE.PointsMaterial({
      color: theme === "light" ? 0x1e1e1e : 0xd8d8d6,
      size: 0.024,
      transparent: true,
      opacity: 0.32,
    });
    const dust = new THREE.Points(dotGeom, dotMat);
    scene.add(dust);

    // Swinging lanyard pivot near top viewport
    const pivot = new THREE.Group();
    pivot.position.set(0, 1.55, 0);
    scene.add(pivot);

    const strapGeom = new THREE.PlaneGeometry(0.16, 1.15);
    const strapMat = new THREE.MeshStandardMaterial({
      color: "#1a1a1c",
      roughness: 0.72,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    const strap = new THREE.Mesh(strapGeom, strapMat);
    strap.position.set(0, -0.57, -0.02);
    pivot.add(strap);

    // Carabiner hardware ring + clip
    const claspGeom = new THREE.TorusGeometry(0.055, 0.012, 12, 24);
    const claspMat = new THREE.MeshStandardMaterial({
      color: "#777c82",
      metalness: 0.9,
      roughness: 0.22,
    });
    const clasp = new THREE.Mesh(claspGeom, claspMat);
    clasp.position.set(0, -1.14, 0.01);
    pivot.add(clasp);

    // Matte dark rounded outer badge housing + crisp light printed inner cardstock
    const passTex = createPassTexture();
    const caseGeom = new THREE.BoxGeometry(1.36, 1.78, 0.052);
    const caseMat = new THREE.MeshStandardMaterial({
      color: "#161618",
      roughness: 0.55,
      metalness: 0.18,
    });
    const badgeCase = new THREE.Mesh(caseGeom, caseMat);
    badgeCase.position.set(0, -2.06, 0);
    pivot.add(badgeCase);

    const faceGeom = new THREE.PlaneGeometry(1.18, 1.6);
    const faceMat = new THREE.MeshStandardMaterial({
      map: passTex,
      roughness: 0.42,
      metalness: 0.05,
    });
    const frontFace = new THREE.Mesh(faceGeom, faceMat);
    frontFace.position.set(0, 0, 0.028);
    badgeCase.add(frontFace);

    const backFace = new THREE.Mesh(faceGeom, faceMat);
    backFace.rotation.y = Math.PI;
    backFace.position.set(0, 0, -0.028);
    badgeCase.add(backFace);

    const phys = {
      angleZ: -0.04,
      velZ: 0,
      angleY: 0.08,
      velY: 0,
      dragging: false,
      lastX: 0,
      lastY: 0,
    };

    const resize = () => {
      const w = stage.clientWidth || window.innerWidth;
      const h = stage.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    const onDown = (e) => {
      phys.dragging = true;
      phys.lastX = e.clientX;
      phys.lastY = e.clientY;
    };
    const onMove = (e) => {
      if (!phys.dragging) {
        const r = stage.getBoundingClientRect();
        const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
        phys.velY += nx * 0.0018;
        return;
      }
      const dx = e.clientX - phys.lastX;
      phys.velZ += dx * 0.0013;
      phys.velY += dx * 0.004;
      phys.lastX = e.clientX;
      phys.lastY = e.clientY;
    };
    const onUp = () => {
      phys.dragging = false;
    };

    stage.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    let raf = 0;
    const animate = (t) => {
      const breeze = Math.sin(t * 0.0011) * 0.00022;
      phys.velZ += -0.062 * phys.angleZ + breeze;
      phys.velZ *= 0.945;
      phys.angleZ += phys.velZ;

      phys.velY += -0.036 * phys.angleY;
      phys.velY *= 0.94;
      phys.angleY += phys.velY;

      pivot.rotation.z = phys.angleZ;
      badgeCase.rotation.y = phys.angleY;
      dust.rotation.z = Math.sin(t * 0.0002) * 0.04;

      renderer.render(scene, camera);
      raf = window.requestAnimationFrame(animate);
    };
    raf = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      stage.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      dotGeom.dispose();
      dotMat.dispose();
      strapGeom.dispose();
      strapMat.dispose();
      claspGeom.dispose();
      claspMat.dispose();
      caseGeom.dispose();
      caseMat.dispose();
      faceGeom.dispose();
      faceMat.dispose();
      passTex.dispose();
      renderer.dispose();
    };
  }, [theme, reducedMotion]);

  return (
    <>
      <section className="studio-hero" aria-label="Interactive 3D Studio Pass">
        <div ref={stageRef} className="lstage" data-cursor="SWING · DRAG">
          {!reducedMotion ? (
            <>
              <canvas ref={canvasRef} className="lstage__canvas" aria-label="Interactive 3D Studio lanyard pass" />
              <span className="lstage__hint text-mono-label">Drag badge · Scroll below</span>
            </>
          ) : (
            <div className="studio__static-fallback">
              <div className="studio__static-badge">
                <div style={{ display: "flex", justifyContent: "space-between" }} className="text-mono-label">
                  <span>STUDIO PASS</span>
                  <span>2026</span>
                </div>
                <div style={{ textAlign: "center" }} className="text-h1">KV</div>
                <div>
                  <p className="text-h4" style={{ margin: "0 0 4px" }}>{PROFILE.name}</p>
                  <p className="text-caption" style={{ margin: 0, opacity: 0.7 }}>{PROFILE.headline}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="studio-body container" aria-labelledby="studio-heading">
        <SectionLabel>Studio &amp; Practice</SectionLabel>
        <h1 id="studio-heading" className="studio__title text-h1">
          <AnimatedLetters text="Engineering grounded AI systems & tactile interfaces." mode="tactile" strength={3} />
        </h1>
        <p className="studio__lead text-lead">
          My work bridges reliable backend infrastructure (PostgreSQL, pgvector, Redis queues, Electron tooling) with responsive, physically-grounded 3D interfaces built in React, Three.js, and GLSL.
        </p>

        <div className="studio__section">
          <SectionLabel>Core capabilities</SectionLabel>
          <ul className="studio__list">
            {CAPABILITIES.map((cap, i) => (
              <li key={cap.name} className="row">
                <span className="text-mono-label u-muted" style={{ minWidth: "2.2rem" }}>
                  0{i + 1}
                </span>
                <span className="row__label text-body">
                  <AnimatedLetters text={cap.name} mode="roll" />
                </span>
                <span className="row__note text-caption">{cap.detail}</span>
                <span className="row__line" aria-hidden="true" />
                <span className="row__tags">
                  <span className="chip row__tag text-tag">{cap.tag}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="studio__cta">
          <Link to="/contact" className="btn btn--solid text-body-sm" data-cursor="DISPATCH">
            <RollText text="Start a conversation" />
            <ArrowRoll direction="right" />
          </Link>
          <a
            href={PROFILE.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="btn text-body-sm"
          >
            <RollText text="Inspect repositories" />
            <ArrowRoll direction="up-right" />
          </a>
        </div>
      </section>
      <Footer />
    </>
  );
}
