import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as THREE from "three";
import gsap from "gsap";
import { PROFILE } from "../data/profile";
import { ArrowRoll, RollText, SectionLabel } from "../components/Primitives";
import AnimatedLetters from "../components/AnimatedLetters";
import Footer from "../components/Footer";
import { veilBus } from "../utils/veilBus";
import "../styles/studio.scss";

const PHYS = {
  gravity: 34,
  damp: 0.988,
  vmax: 0.14,
  follow: 0.2,
  hold: 0.55,
  stretch: 0.9,
  throw: 0.45,
  breeze: 0.0012,
  nudge: 0.01,
  nudgeEvery: 8,
  flip: 0.012,
  brake: 0.5,
  catch: 0.022,
  iters: 10,
  bend: 0.35,
  push: 0.24,
  face: 0.0032,
  faceHeld: 0.4,
  restY: -0.35,
  seg: 0.22,
};

const PASS_W = 2.5;
const PASS_H = 3.5;
const PASS_THICK = 0.03;
const CASE_DEPTH = 0.09;
const CASE_RADIUS = 0.2;
const CLIP_Y = 2.02;
const CORD_DROP = 0.72;
const STRAP_W = 0.46;

function roundedRectShape(w, h, r, shape = new THREE.Shape()) {
  const hw = w / 2;
  const hh = h / 2;
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

function hashSeed(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function addPaperSpecks(ctx, w, h, seed) {
  for (let i = 0; i < 6500; i++) {
    const x = hashSeed(seed + i * 2.1) * w;
    const y = hashSeed(seed + i * 3.7) * h;
    const r = hashSeed(seed + i * 5.3);
    ctx.fillStyle = r > 0.5 ? `rgba(0,0,0,${0.03 + r * 0.045})` : `rgba(255,255,255,${0.12 + r * 0.24})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
}

function createFrontTexture() {
  const w = 1000;
  const h = 1400;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#efeeeb";
  ctx.fillRect(0, 0, w, h);
  addPaperSpecks(ctx, w, h, 11);

  ctx.fillStyle = "rgba(30,30,30,0.58)";
  ctx.font = "500 28px 'Geist Mono Variable', ui-monospace, monospace";
  ctx.fillText("STUDIO PASS", 88, 110);
  ctx.textAlign = "right";
  ctx.fillText("2026", 912, 110);
  ctx.textAlign = "left";

  // Centered dark tile with KV crest
  const tile = 290;
  const tx = (w - tile) / 2;
  const ty = 375;
  ctx.fillStyle = "#171719";
  ctx.beginPath();
  ctx.roundRect(tx, ty, tile, tile, 58);
  ctx.fill();
  ctx.fillStyle = "#e06a4a";
  ctx.fillRect(tx + 66, ty + 78, 28, 134);
  ctx.fillStyle = "#f7f7f7";
  ctx.font = "700 132px 'DM Sans Variable', system-ui, sans-serif";
  ctx.fillText("KV", tx + 106, ty + 190);

  ctx.fillStyle = "#1e1e1e";
  ctx.font = "500 84px 'DM Sans Variable', system-ui, sans-serif";
  ctx.fillText(PROFILE.name, 84, 1074);
  ctx.fillStyle = "rgba(30,30,30,0.6)";
  ctx.font = "400 40px 'DM Sans Variable', system-ui, sans-serif";
  ctx.fillText("AI Engineer & Creative 3D Developer", 88, 1138);

  ctx.fillStyle = "rgba(30,30,30,0.18)";
  ctx.fillRect(88, 1226, 824, 2);

  ctx.fillStyle = "#1e1e1e";
  ctx.font = "500 28px 'Geist Mono Variable', ui-monospace, monospace";
  ctx.fillText("FLOW SYSTEMS", 88, 1296);
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(30,30,30,0.6)";
  ctx.fillText("INDIA · IST", 912, 1296);
  ctx.textAlign = "left";

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBackTexture() {
  const w = 1000;
  const h = 1400;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#efeeeb";
  ctx.fillRect(0, 0, w, h);
  addPaperSpecks(ctx, w, h, 29);

  ctx.fillStyle = "#1e1e1e";
  ctx.font = "500 94px 'DM Sans Variable', system-ui, sans-serif";
  ctx.fillText("Grounded AI", 84, 418);
  ctx.fillText("& 3D interfaces.", 84, 524);

  // Clean synthetic barcode strip
  let bx = 88;
  let step = 0;
  while (bx < 612) {
    const bw = 2 + Math.floor(hashSeed(500 + step) * 4) * 2;
    if (hashSeed(900 + step) > 0.42) {
      ctx.fillRect(bx, 1160, bw, 92);
    }
    bx += bw + 2;
    step++;
  }

  ctx.fillStyle = "rgba(30,30,30,0.6)";
  ctx.font = "500 28px 'Geist Mono Variable', ui-monospace, monospace";
  ctx.textAlign = "right";
  ctx.fillText("KISHORE.SYS", 912, 1248);
  ctx.textAlign = "left";
  ctx.fillText("STUDIO PASS", 88, 1296);
  ctx.textAlign = "right";
  ctx.fillText("2026", 912, 1296);
  ctx.textAlign = "left";

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStrapTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 1024;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#151517";
  ctx.fillRect(0, 0, 256, 1024);

  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  ctx.lineWidth = 1.2;
  for (let y = -1024; y < 1280; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + 256);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(128, 0);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = "#70747a";
  ctx.font = "500 50px 'Geist Mono Variable', ui-monospace, monospace";
  ctx.textBaseline = "middle";
  const stamp = "KISHORE VARMA   ✱   ";
  const tw = ctx.measureText(stamp).width;
  const count = Math.ceil(1024 / tw) + 1;
  for (let i = 0; i < count; i++) {
    ctx.fillText(stamp, i * tw, 0);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createWeaveBumpTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = "#a8a8a8";
  ctx.lineWidth = 1.5;
  for (let y = -128; y < 256; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y + 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 40);
  return tex;
}

const makeNode = (x, y, z, w = 1) => ({ x, y, z, px: x, py: y, pz: z, w });
const nodeDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const makeConstraint = (a, b, k = 1) => ({ a, b, d: nodeDist(a, b), k });

function solveConstraint(c) {
  const dx = c.b.x - c.a.x;
  const dy = c.b.y - c.a.y;
  const dz = c.b.z - c.a.z;
  const d = Math.hypot(dx, dy, dz) || 1e-6;
  const wSum = c.a.w + c.b.w;
  if (!wSum) return;
  const diff = ((d - c.d) / d) * c.k;
  const wa = (diff * c.a.w) / wSum;
  const wb = (diff * c.b.w) / wSum;
  c.a.x += dx * wa;
  c.a.y += dy * wa;
  c.a.z += dz * wa;
  c.b.x -= dx * wb;
  c.b.y -= dy * wb;
  c.b.z -= dz * wb;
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
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(Boolean(mq.matches));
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
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(-3, 4, 5);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffffff, 0.65);
    fillLight.position.set(3, 1, 4);
    scene.add(fillLight);

    const ambLight = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambLight);

    // Materials
    const clipMetalMat = new THREE.MeshStandardMaterial({ color: 0x2b2d33, metalness: 0.9, roughness: 0.34 });
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: theme === "light" ? 0x1e1e1e : 0x242426,
      metalness: 0,
      roughness: 0.52,
    });
    const bumpTex = createWeaveBumpTexture();
    const strapTex = createStrapTexture();
    strapTex.anisotropy = maxAniso;
    const strapMat = new THREE.MeshStandardMaterial({
      map: strapTex,
      bumpMap: bumpTex,
      bumpScale: 0.6,
      roughness: 0.92,
      metalness: 0,
      side: THREE.DoubleSide,
    });

    const frontTex = createFrontTexture();
    const backTex = createBackTexture();
    [frontTex, backTex].forEach((tx) => {
      tx.anisotropy = maxAniso;
    });
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xdedbd8, roughness: 1, metalness: 0 });
    const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.94, metalness: 0 });
    const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.94, metalness: 0 });

    // Badge Rig (beveled housing + top tab grommet + two-sided card + invisible raycast hitbox)
    const badgeGroup = new THREE.Group();
    scene.add(badgeGroup);

    const outerShape = roundedRectShape(PASS_W + 0.22, PASS_H + 0.22, CASE_RADIUS);
    outerShape.holes.push(roundedRectShape(2.3, 3.3, 0.05));
    const outerGeom = new THREE.ExtrudeGeometry(outerShape, {
      depth: CASE_DEPTH,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
    });
    outerGeom.translate(0, 0, -CASE_DEPTH / 2);
    const outerMesh = new THREE.Mesh(outerGeom, sleeveMat);
    outerMesh.castShadow = true;
    badgeGroup.add(outerMesh);

    const tabShape = roundedRectShape(0.62, 0.4, 0.16);
    const hole = new THREE.Path();
    hole.absarc(0, 0.16, 0.075, 0, Math.PI * 2, true);
    tabShape.holes.push(hole);
    const tabGeom = new THREE.ExtrudeGeometry(tabShape, {
      depth: CASE_DEPTH * 0.8,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    tabGeom.translate(0, 1.86, -0.036);
    const tabMesh = new THREE.Mesh(tabGeom, sleeveMat);
    badgeGroup.add(tabMesh);

    const cardGeom = new THREE.BoxGeometry(PASS_W, PASS_H, PASS_THICK);
    const cardMesh = new THREE.Mesh(cardGeom, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat]);
    cardMesh.position.z = CASE_DEPTH / 2 - 0.028 - PASS_THICK / 2;
    badgeGroup.add(cardMesh);

    const hitboxGeom = new THREE.PlaneGeometry(PASS_W + 0.3, PASS_H + 0.55);
    const hitboxMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      colorWrite: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const hitboxMesh = new THREE.Mesh(hitboxGeom, hitboxMat);
    hitboxMesh.position.y = 0.16;
    badgeGroup.add(hitboxMesh);

    // Metallic carabiner clasp assembly
    const claspGroup = new THREE.Group();
    scene.add(claspGroup);
    {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.15, 0.1), clipMetalMat);
      claspGroup.add(bar);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 14), clipMetalMat);
      neck.position.y = -0.35;
      claspGroup.add(neck);
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.026, 12, 32, Math.PI * 1.55), clipMetalMat);
      hook.position.set(0, -0.63, 0.06);
      hook.rotation.z = Math.PI * 0.72;
      claspGroup.add(hook);
    }

    // Dynamic 56-segment Catmull-Rom strap ribbon geometry
    const SEGS = 56;
    const strapGeom = new THREE.BufferGeometry();
    const sPos = new Float32Array(SEGS * 6);
    const sNorm = new Float32Array(SEGS * 6);
    const sUv = new Float32Array(SEGS * 4);
    const sIdx = [];
    for (let i = 0; i < SEGS - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      sIdx.push(a, c, b, b, c, d);
    }
    strapGeom.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
    strapGeom.setAttribute("normal", new THREE.BufferAttribute(sNorm, 3));
    strapGeom.setAttribute("uv", new THREE.BufferAttribute(sUv, 2));
    strapGeom.setIndex(sIdx);
    const strapMesh = new THREE.Mesh(strapGeom, strapMat);
    strapMesh.frustumCulled = false;
    scene.add(strapMesh);

    // Physics state: 4 corners + clip anchor + Z stabilizer + Verlet chain
    const ceilingAnchor = makeNode(0, 6, 0, 0);
    const corners = [
      makeNode(-PASS_W / 2, PASS_H / 2, 0),
      makeNode(PASS_W / 2, PASS_H / 2, 0),
      makeNode(PASS_W / 2, -PASS_H / 2, 0),
      makeNode(-PASS_W / 2, -PASS_H / 2, 0),
    ];
    const clipNode = makeNode(0, CLIP_Y, 0);
    const zStab = makeNode(0, 0, -1.1);
    const cardNodes = [...corners, clipNode, zStab];
    const cardRest = cardNodes.map((p) => new THREE.Vector3(p.x, p.y, p.z));
    const cardConstraints = [];
    for (let i = 0; i < cardNodes.length; i++) {
      for (let j = i + 1; j < cardNodes.length; j++) {
        cardConstraints.push(makeConstraint(cardNodes[i], cardNodes[j]));
      }
    }

    let strapNodes = [];
    let strapConstraints = [];
    let halfH = 4;
    let camDist = 14;
    let grabNode = null;
    let grabZ = 0;

    const placeRig = (cx, cy, cz, ry = 0, rx = 0) => {
      const mat = new THREE.Matrix4().makeRotationY(ry).multiply(new THREE.Matrix4().makeRotationX(rx));
      mat.setPosition(cx, cy, cz);
      cardNodes.forEach((node, idx) => {
        const v = cardRest[idx].clone().applyMatrix4(mat);
        node.x = node.px = v.x;
        node.y = node.py = v.y;
        node.z = node.pz = v.z;
      });
    };

    const buildChain = (drop = false) => {
      ceilingAnchor.x = ceilingAnchor.px = 0;
      ceilingAnchor.y = ceilingAnchor.py = halfH + 0.6;
      ceilingAnchor.z = ceilingAnchor.pz = 0;

      const clipRestY = PHYS.restY + CLIP_Y + CORD_DROP;
      const span = Math.max(0.6, ceilingAnchor.y - clipRestY);
      const count = Math.max(4, Math.round(span / PHYS.seg) + 1);
      const step = span / (count - 1);

      strapNodes = [];
      for (let i = 0; i < count; i++) {
        const ny = drop ? ceilingAnchor.y - i * step * 0.45 : ceilingAnchor.y - i * step;
        strapNodes.push(makeNode(0, ny, 0, i === 0 ? 0 : 1));
      }
      strapNodes[0] = ceilingAnchor;

      strapConstraints = [];
      for (let i = 0; i < count - 1; i++) {
        const c = makeConstraint(strapNodes[i], strapNodes[i + 1], PHYS.stretch);
        c.d = step;
        strapConstraints.push(c);
      }
      for (let i = 0; i < count - 2; i++) {
        const c = makeConstraint(strapNodes[i], strapNodes[i + 2], PHYS.bend);
        c.d = step * 2;
        strapConstraints.push(c);
      }

      const endNode = strapNodes[count - 1];
      if (drop) {
        placeRig(0.25, endNode.y - CLIP_Y - CORD_DROP, 0, 0.15, -0.12);
        cardNodes.forEach((n) => {
          n.px = n.x - 0.008;
        });
      } else {
        placeRig(0, PHYS.restY, 0);
      }

      const link0 = makeConstraint(endNode, clipNode);
      link0.d = CORD_DROP;
      strapConstraints.push(link0);
      const link1 = makeConstraint(strapNodes[count - 2], clipNode, 0.6);
      link1.d = step + CORD_DROP;
      strapConstraints.push(link1);

      if (drop) {
        [...strapNodes, ...cardNodes].forEach((n) => {
          n.y += 4.2;
          n.py += 4.2;
        });
      }
    };

    const resize = () => {
      const r = stage.getBoundingClientRect();
      const w = Math.max(1, r.width);
      const h = Math.max(1, r.height);
      renderer.setSize(w, h, false);
      const tanHalf = Math.tan((28 / 2) * (Math.PI / 180));
      const asp = w / h;
      camDist = Math.max(4.4 / (0.6 * 2 * tanHalf), 4.4 / (asp * 2 * tanHalf));
      camera.aspect = asp;
      camera.position.set(0, 0, camDist);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      halfH = camDist * tanHalf;
    };

    resize();
    buildChain(true);

    if (veilBus.active) {
      window.addEventListener(
        "veil:reveal",
        () => {
          gsap.to(ceilingAnchor, { y: halfH + 0.6, duration: 1.05, ease: "expo.out", overwrite: true });
        },
        { once: true }
      );
    } else {
      gsap.to(ceilingAnchor, { y: halfH + 0.6, duration: 1.05, ease: "expo.out", overwrite: true });
    }

    // Raycast interaction (drag, brush strap, click to flip)
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const pointerState = { on: false, down: false, moved: 0, downAt: 0 };
    const hitVec = new THREE.Vector3();

    const updateNdc = (e) => {
      const r = stage.getBoundingClientRect();
      ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      ndc.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    };

    const projectToPlane = (zPlane, out) => {
      raycaster.setFromCamera(ndc, camera);
      const orig = raycaster.ray.origin;
      const dir = raycaster.ray.direction;
      const t = (zPlane - orig.z) / (dir.z || -1e-5);
      return out.copy(orig).addScaledVector(dir, t);
    };

    const basisX = new THREE.Vector3();
    const basisY = new THREE.Vector3();
    const basisZ = new THREE.Vector3();
    const centerPos = new THREE.Vector3();
    const flipOrigin = new THREE.Vector3();
    let flipTicks = 0;
    let nudgeDir = 1;
    let simTime = 0;
    let nextNudgeAt = 3.5;

    const computeBasis = () => {
      const [c0, c1, c2, c3] = corners;
      basisX.set(c1.x - c0.x + (c2.x - c3.x), c1.y - c0.y + (c2.y - c3.y), c1.z - c0.z + (c2.z - c3.z)).normalize();
      basisY.set(c0.x - c3.x + (c1.x - c2.x), c0.y - c3.y + (c1.y - c2.y), c0.z - c3.z + (c1.z - c2.z));
      basisZ.crossVectors(basisX, basisY).normalize();
      basisY.crossVectors(basisZ, basisX).normalize();
    };

    const onMove = (e) => {
      updateNdc(e);
      pointerState.on = true;
      if (pointerState.down) {
        pointerState.moved += Math.hypot(e.movementX || 0, e.movementY || 0);
      }
      if (!grabNode) {
        raycaster.setFromCamera(ndc, camera);
        stage.style.cursor = raycaster.intersectObject(hitboxMesh, false).length ? "grab" : "";
      } else {
        stage.style.cursor = "grabbing";
      }
    };

    const onDown = (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      updateNdc(e);
      pointerState.down = true;
      pointerState.moved = 0;
      pointerState.downAt = performance.now();
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObject(hitboxMesh, false)[0];
      if (hit) {
        e.preventDefault();
        grabZ = hit.point.z;
        grabNode = makeNode(hit.point.x, hit.point.y, hit.point.z, 0);
        cardConstraints.forEach((_, idx, arr) => {
          if (arr[idx].a === grabNode || arr[idx].b === grabNode) arr.splice(idx, 1);
        });
        cardNodes.forEach((n) => cardConstraints.push(makeConstraint(grabNode, n, PHYS.hold)));
        stage.style.cursor = "grabbing";
      }
    };

    const onUp = () => {
      if (!pointerState.down) return;
      pointerState.down = false;
      const hadGrab = !!grabNode;
      if (grabNode) {
        const old = grabNode;
        grabNode = null;
        for (let i = cardConstraints.length - 1; i >= 0; i--) {
          if (cardConstraints[i].a === old || cardConstraints[i].b === old) cardConstraints.splice(i, 1);
        }
        cardNodes.forEach((n) => {
          n.px = n.x - (n.x - n.px) * PHYS.throw;
          n.py = n.y - (n.y - n.py) * PHYS.throw;
          n.pz = n.z - (n.z - n.pz) * PHYS.throw;
        });
        stage.style.cursor = "grab";
      }
      if (hadGrab && pointerState.moved < 6 && performance.now() - pointerState.downAt < 340) {
        computeBasis();
        flipOrigin.copy(basisZ);
        flipTicks = 90;
      }
    };

    const stepPhysics = (dt) => {
      simTime += dt;
      const breezeX = Math.sin(simTime * 0.7) * PHYS.breeze * dt;
      const breezeZ = Math.sin(simTime * 0.43 + 1.3) * PHYS.breeze * 0.5 * dt;
      const gravY = -PHYS.gravity * dt * dt;

      for (const n of [...strapNodes, ...cardNodes]) {
        if (!n.w) continue;
        let vx = (n.x - n.px) * PHYS.damp;
        let vy = (n.y - n.py) * PHYS.damp;
        let vz = (n.z - n.pz) * PHYS.damp;
        const vLen = Math.hypot(vx, vy, vz);
        if (vLen > PHYS.vmax) {
          const s = PHYS.vmax / vLen;
          vx *= s;
          vy *= s;
          vz *= s;
        }
        n.px = n.x;
        n.py = n.y;
        n.pz = n.z;
        n.x += vx + breezeX;
        n.y += vy + gravY;
        n.z += vz + breezeZ;
      }

      // Pointer brush push against fabric strap
      if (pointerState.on && !grabNode) {
        raycaster.setFromCamera(ndc, camera);
        const ro = raycaster.ray.origin;
        const rd = raycaster.ray.direction;
        const tmp = new THREE.Vector3();
        for (const n of strapNodes) {
          if (!n.w) continue;
          tmp.set(n.x, n.y, n.z).sub(ro);
          const proj = tmp.dot(rd);
          tmp.addScaledVector(rd, -proj);
          const d = tmp.length();
          if (d < PHYS.push && d > 1e-4) {
            const k = ((PHYS.push - d) / d) * 0.34;
            n.x += tmp.x * k;
            n.y += tmp.y * k;
            n.z += tmp.z * k;
          }
        }
      }

      // Soft front-facing restoring torque
      const facePull = grabNode ? PHYS.face * PHYS.faceHeld : PHYS.face;
      const avgZ = (corners[0].z + corners[1].z + corners[2].z + corners[3].z) * 0.25;
      for (let i = 0; i < 4; i++) corners[i].z += (0 - corners[i].z) * facePull;
      clipNode.z += (0 - clipNode.z) * facePull;
      const stabSign = zStab.z - avgZ < 0 ? -1 : 1;
      zStab.z += (stabSign * 1.1 - zStab.z) * facePull;

      // Ambient gentle sway nudge + click flip impulse
      if (simTime >= nextNudgeAt && !grabNode) {
        nudgeDir = -nudgeDir;
        strapNodes.forEach((n, i) => {
          if (i > 0) {
            const frac = i / Math.max(1, strapNodes.length - 1);
            n.px -= nudgeDir * PHYS.nudge * frac * frac;
          }
        });
        cardNodes.forEach((n, idx) => {
          n.px -= nudgeDir * PHYS.nudge * 0.9;
          n.pz -= Math.sign(cardRest[idx].x || 0) * nudgeDir * PHYS.nudge * 0.45;
        });
        nextNudgeAt = simTime + PHYS.nudgeEvery * (0.6 + Math.random() * 0.8);
      }

      if (flipTicks > 0) {
        computeBasis();
        if (basisZ.dot(flipOrigin) < -0.15) {
          flipTicks = 0;
          cardNodes.forEach((n) => {
            n.px = n.x - (n.x - n.px) * PHYS.brake;
            n.py = n.y - (n.y - n.py) * PHYS.brake;
            n.pz = n.z - (n.z - n.pz) * PHYS.brake;
          });
        } else {
          flipTicks--;
          cardNodes.forEach((n, idx) => {
            const sx = Math.sign(cardRest[idx].x || 0);
            n.x += basisZ.x * sx * PHYS.flip;
            n.y += basisZ.y * sx * PHYS.flip;
            n.z += basisZ.z * sx * PHYS.flip;
          });
        }
      }

      if (grabNode) {
        projectToPlane(grabZ, hitVec);
        grabNode.x += (hitVec.x - grabNode.x) * PHYS.follow;
        grabNode.y += (hitVec.y - grabNode.y) * PHYS.follow;
        grabNode.z += (hitVec.z - grabNode.z) * PHYS.follow;
      }

      for (let iter = 0; iter < PHYS.iters; iter++) {
        for (let i = 0; i < strapConstraints.length; i++) solveConstraint(strapConstraints[i]);
        for (let i = 0; i < cardConstraints.length; i++) solveConstraint(cardConstraints[i]);
      }
    };

    const syncMeshes = () => {
      computeBasis();
      const [c0, c1, c2, c3] = corners;
      centerPos.set((c0.x + c1.x + c2.x + c3.x) * 0.25, (c0.y + c1.y + c2.y + c3.y) * 0.25, (c0.z + c1.z + c2.z + c3.z) * 0.25);
      badgeGroup.matrix.makeBasis(basisX, basisY, basisZ).setPosition(centerPos);
      badgeGroup.matrixAutoUpdate = false;
      badgeGroup.matrixWorldNeedsUpdate = true;

      const tail = strapNodes[strapNodes.length - 1];
      const clipA = new THREE.Vector3(tail.x, tail.y, tail.z).sub(new THREE.Vector3(clipNode.x, clipNode.y, clipNode.z)).normalize();
      const clipC = basisZ.clone().sub(clipA.clone().multiplyScalar(clipA.dot(basisZ))).normalize();
      const clipB = clipA.clone().cross(clipC).normalize();
      claspGroup.matrix.makeBasis(clipB, clipA, clipC).setPosition(tail.x, tail.y, tail.z);
      claspGroup.matrixAutoUpdate = false;
      claspGroup.matrixWorldNeedsUpdate = true;

      // Update Catmull-Rom 56-segment ribbon vertices
      const nCount = strapNodes.length;
      const sampleSpline = (t, out) => {
        const f = t * (nCount - 1);
        const i = Math.min(nCount - 2, Math.floor(f));
        const a = f - i;
        const p0 = strapNodes[Math.max(0, i - 1)];
        const p1 = strapNodes[i];
        const p2 = strapNodes[i + 1];
        const p3 = strapNodes[Math.min(nCount - 1, i + 2)];
        const a2 = a * a;
        const a3 = a2 * a;
        return out.set(
          0.5 * (2 * p1.x + (-p0.x + p2.x) * a + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * a2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * a3),
          0.5 * (2 * p1.y + (-p0.y + p2.y) * a + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * a2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * a3),
          0.5 * (2 * p1.z + (-p0.z + p2.z) * a + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * a2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * a3)
        );
      };

      const pt = new THREE.Vector3();
      const ptNext = new THREE.Vector3();
      const norm = new THREE.Vector3();
      const side = new THREE.Vector3();
      const fwd = new THREE.Vector3(0, 0, 1);
      let prevPt = null;
      let arcLen = 0;

      for (let i = 0; i < SEGS; i++) {
        const u = i / (SEGS - 1);
        sampleSpline(u, pt);
        sampleSpline(Math.min(1, u + 0.01), ptNext).sub(pt).normalize();
        if (prevPt) arcLen += pt.distanceTo(prevPt);
        prevPt = prevPt ? prevPt.copy(pt) : pt.clone();

        const blend = THREE.MathUtils.smoothstep(u, 0.3, 1.0);
        const signedBlend = basisZ.z < 0 ? -blend : blend;
        norm.copy(fwd).multiplyScalar(1 - blend).addScaledVector(basisZ, signedBlend);
        norm.addScaledVector(ptNext, -norm.dot(ptNext)).normalize();
        side.crossVectors(ptNext, norm).normalize();

        const base = i * 6;
        sPos[base] = pt.x - side.x * STRAP_W * 0.5;
        sPos[base + 1] = pt.y - side.y * STRAP_W * 0.5;
        sPos[base + 2] = pt.z - side.z * STRAP_W * 0.5;
        sPos[base + 3] = pt.x + side.x * STRAP_W * 0.5;
        sPos[base + 4] = pt.y + side.y * STRAP_W * 0.5;
        sPos[base + 5] = pt.z + side.z * STRAP_W * 0.5;

        sNorm[base] = sNorm[base + 3] = norm.x;
        sNorm[base + 1] = sNorm[base + 4] = norm.y;
        sNorm[base + 2] = sNorm[base + 5] = norm.z;

        const vCoord = arcLen / (STRAP_W * 4);
        sUv[i * 4] = 0;
        sUv[i * 4 + 1] = vCoord;
        sUv[i * 4 + 2] = 1;
        sUv[i * 4 + 3] = vCoord;
      }

      strapGeom.attributes.position.needsUpdate = true;
      strapGeom.attributes.normal.needsUpdate = true;
      strapGeom.attributes.uv.needsUpdate = true;
    };

    stage.addEventListener("pointermove", onMove, { passive: true });
    stage.addEventListener("pointerleave", () => { pointerState.on = false; });
    stage.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("resize", resize);

    let lastFrame = performance.now();
    let accum = 0;
    const STEP = 1 / 120;
    let raf = 0;

    const loop = (now) => {
      const dt = Math.min((now - lastFrame) / 1000, 1 / 20);
      lastFrame = now;
      accum += dt;
      let sub = 0;
      while (accum >= STEP && sub < 8) {
        stepPhysics(STEP);
        accum -= STEP;
        sub++;
      }
      syncMeshes();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("resize", resize);
      outerGeom.dispose();
      tabGeom.dispose();
      cardGeom.dispose();
      hitboxGeom.dispose();
      strapGeom.dispose();
      frontTex.dispose();
      backTex.dispose();
      strapTex.dispose();
      bumpTex.dispose();
      clipMetalMat.dispose();
      sleeveMat.dispose();
      strapMat.dispose();
      edgeMat.dispose();
      frontMat.dispose();
      backMat.dispose();
      hitboxMat.dispose();
      renderer.dispose();
    };
  }, [theme, reducedMotion]);

  return (
    <>
      <section className="studio-hero" aria-label="Interactive 3D Studio Pass">
        <div ref={stageRef} className="lstage" data-lanyard="" data-cursor="GRAB · THROW · CLICK FLIP">
          {!reducedMotion ? (
            <>
              <canvas ref={canvasRef} className="lstage__canvas" aria-label="Interactive 3D Studio lanyard pass" />
              <span className="lstage__hint text-mono-label">Grab &amp; swing badge · Click to flip · Scroll below</span>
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
