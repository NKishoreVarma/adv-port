import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as THREE from "three";
import { PROJECTS } from "../data/projects";
import {
  createPlateLogoDataUrl,
  createProjectArtworkDataUrl,
  createProjectDepthDataUrl,
} from "../utils/projectArtwork";
import { RollText, SectionLabel } from "./Primitives";
import AnimatedLetters from "./AnimatedLetters";
import { veilBus } from "../utils/veilBus";
import "../styles/wheels.scss";

const SHEET_WARP_GLSL = `
  uniform float uVel;
  uniform float uBend;
  uniform float uJerk;
  uniform float uTrail;
  uniform float uWarp;
  uniform float uPush;
  uniform float uRestWarp;
  uniform float uTravelX;
  uniform float uFocus;
  uniform float uDrift;
  uniform float uArc;
  uniform float uShear;
  uniform float uStir;
  uniform float uStirT;
  uniform float uHead;
  uniform float uStirOn;
  uniform float uTube;

  vec3 sheetWarp(vec3 p, vec2 uv) {
    float PI = 3.141592653589793;
    float breath =
      sin(uv.x * PI * 1.3 + uStirT) * sin(uv.y * PI * 1.1 - uStirT * 0.7) * 0.6 +
      sin((uv.x + uv.y) * PI * 1.9 + uStirT * 1.3) * 0.4;
    vec2 q = (uv - 0.5) * 2.0 + vec2(1e-4, 1e-4);
    float t = atan(q.y, q.x) / 6.28318530718 + 0.5;
    float d1 = abs(fract(t - uHead + 0.5) - 0.5);
    float rim = smoothstep(0.15, 1.0, max(abs(q.x), abs(q.y)));
    float lift = exp(-d1 * d1 * 65.0) * rim;
    p.z += uStir * (breath * 0.8 + lift * uStirOn * 0.3);

    p.x += uDrift * uFocus;
    p.z += uArc * sin(uv.x * PI) * (0.35 + 0.65 * uFocus);

    float w = (uVel + uJerk * 0.45) * uBend;
    p.z += sin(uv.x * PI * 1.6 + uVel * 5.0) * sin(uv.y * PI) * w * 0.8;
    p.z += sin(uv.y * PI) * w * 0.6;
    p.x += (uv.y - 0.5) * uVel * uShear;

    float tv = mix(uv.y, uv.x, uTravelX) - 0.5;
    float behind = clamp(-sign(uVel) * tv * 2.0, 0.0, 1.0);
    p.z -= behind * behind * abs(uVel) * uTrail;

    float across = sin(mix(uv.x, uv.y, uTravelX) * PI);
    float along = across * (tv * 2.0 * (abs(uVel) * uWarp + uRestWarp * uFocus) + uVel * uPush);
    if (uTravelX > 0.5) p.x += along; else p.y += along;

    float bx = sin(uv.y * PI), by = sin(uv.x * PI);
    p.x += (uv.x - 0.5) * 2.0 * bx * uTube * 0.6;
    p.y += (uv.y - 0.5) * 2.0 * by * uTube;
    p.z += bx * by * uTube;
    return p;
  }
`;

const CARD_VERT = `
  ${SHEET_WARP_GLSL}
  uniform vec2 uSize;
  uniform vec2 uPar;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vVp;
  varying vec3 vLp;

  void main() {
    vUv = uv;
    vec3 p = sheetWarp(position, uv);
    vec2 e = vec2(0.02);
    vec3 xa = sheetWarp(position + vec3(e.x * uSize.x, 0.0, 0.0), uv + vec2(e.x, 0.0));
    vec3 xb = sheetWarp(position - vec3(e.x * uSize.x, 0.0, 0.0), uv - vec2(e.x, 0.0));
    vec3 ya = sheetWarp(position + vec3(0.0, e.y * uSize.y, 0.0), uv + vec2(0.0, e.y));
    vec3 yb = sheetWarp(position - vec3(0.0, e.y * uSize.y, 0.0), uv - vec2(0.0, e.y));
    vN = normalize(normalMatrix * normalize(cross(xa - xb, ya - yb)));
    vec4 vp = modelViewMatrix * vec4(p, 1.0);
    vVp = vp.xyz;
    vLp = (modelViewMatrix * vec4(uPar.x * 0.75 * uSize.x, uPar.y * 0.75 * uSize.x, 0.6 * uSize.y, 1.0)).xyz;
    gl_Position = projectionMatrix * vp;
  }
`;

const CARD_FRAG = `
  uniform sampler2D uMap;
  uniform sampler2D uDepth;
  uniform vec2 uSize;
  uniform float uRadius;
  uniform float uFocus;
  uniform float uFish;
  uniform float uDim;
  uniform float uHover;
  uniform float uSheen;
  uniform float uSheenK;
  uniform float uDepthPar;
  uniform vec2 uPar;
  uniform float uVel;
  uniform float uSpoke;
  uniform float uLamp;
  uniform float uPulse;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vVp;
  varying vec3 vLp;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float sdRoundRect(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 pos = (vUv - 0.5) * uSize;
    float dist = sdRoundRect(pos, uSize * 0.5, uRadius);
    float aa = fwidth(dist);
    float shape = 1.0 - smoothstep(-aa, aa, dist);
    if (shape < 0.004) discard;

    vec2 uv = vUv;
    float dep = texture2D(uDepth, uv).r;
    float rim = smoothstep(0.0, 0.08, uv.x) * smoothstep(0.0, 0.08, 1.0 - uv.x)
              * smoothstep(0.0, 0.08, uv.y) * smoothstep(0.0, 0.08, 1.0 - uv.y);
    uv += uPar * uDepthPar * uHover * (dep - 0.5) * rim;

    vec2 sh = uPar * 0.013 * uHover;
    uv = 0.5 + (uv - 0.5) * (1.0 - 2.0 * abs(sh)) + sh;
    vec2 lensC = vec2(0.5) + uPar * 0.05 * uHover;
    vec2 cc = uv - lensC;
    float k = uFish * uFocus + 0.08 * uPulse;
    vec2 nearE = vec2(0.5) - abs(lensC - vec2(0.5));
    float dmin = min(nearE.x, nearE.y);
    uv = lensC + cc * (1.0 - k * dot(cc, cc)) / max(0.05, 1.0 - k * dmin * dmin);

    float blur = abs(uVel) * 0.009;
    vec3 col;
    if (blur > 0.0005 || uPulse > 0.02) {
      vec2 radial = normalize(cc + 1e-4) * (0.003 * uPulse + blur * 0.5);
      col.r = texture2D(uMap, uv + radial).r;
      col.g = texture2D(uMap, uv).g;
      col.b = texture2D(uMap, uv - radial).b;
    } else {
      col = texture2D(uMap, uv).rgb;
    }

    // Specular paper/glass sheen
    vec3 V = normalize(-vVp);
    vec3 L = normalize(vLp - vVp);
    vec3 H = normalize(V + L);
    float spec = pow(max(dot(normalize(vN), H), 0.0), uSheenK);
    float glaze = pow(1.0 - max(dot(normalize(vN), V), 0.0), 4.0) * 0.35;
    col = mix(col, vec3(1.0), clamp((spec * uSheen + glaze * 0.25) * uHover, 0.0, 1.0));

    // Cylinder lamp shading & focus hierarchy (keeps neighbor proof artwork visible and vibrant)
    float lit = cos(clamp(uSpoke, -3.14159, 3.14159)) * 0.5 + 0.5;
    col *= mix(1.0 - uLamp, 1.0, lit);
    col *= mix(1.0 - uDim, 1.0, uFocus);

    // Subtle photographic paper grain
    col += (hash(vUv * 512.0) - 0.5) * 0.028;

    gl_FragColor = vec4(col, shape);
  }
`;

const RING_VERT = `
  ${SHEET_WARP_GLSL}
  uniform vec2 uSize;
  varying vec2 vP;
  void main() {
    vP = position.xy;
    vec2 cuv = 0.5 + position.xy / uSize;
    vec3 p = sheetWarp(position, cuv);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const RING_FRAG = `
  uniform vec2 uHalf;
  uniform float uR;
  uniform float uW;
  uniform float uOn;
  uniform float uHead;
  uniform float uHead2;
  uniform float uBase;
  uniform float uCur;
  uniform float uShine;
  uniform vec3 uColor;
  varying vec2 vP;

  float sdRR(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    float d = sdRR(vP, uHalf, uR);
    float aa = fwidth(d);
    float band = 1.0 - smoothstep(uW, uW + aa, abs(d));
    float glow = exp(-(d * d) / (uW * uW * 16.0)) * 0.32;
    vec2 q = vP / (uHalf + uR);
    float t = atan(q.y, q.x) / 6.28318530718 + 0.5;
    float d1 = abs(fract(t - uHead + 0.5) - 0.5);
    float head = exp(-d1 * d1 * 220.0);
    float d2 = abs(fract(t + uHead2 + 0.27 + 0.5) - 0.5);
    float spot = exp(-d2 * d2 * 55.0) * 0.28;
    float d3 = abs(fract(t - uCur + 0.5) - 0.5);
    float shine = exp(-d3 * d3 * 48.0) * uShine;
    float a = (band + glow) * (uBase + head + spot + shine) * uOn;
    gl_FragColor = vec4(uColor, a);
  }
`;

function createRoundedRectShape(width, height, radius) {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

function wrapAngle(a, period) {
  const w = ((a % period) + period) % period;
  return w > period / 2 ? w - period : w;
}

function SplitDrumText({ text, turning }) {
  const words = useMemo(() => String(text).split(" "), [text]);
  let idx = 0;

  return (
    <span className={`hv2__drum ${turning ? "is-turning" : ""}`}>
      {words.map((word, wi) => (
        <span key={`${wi}-${word}`}>
          <span className="hv2__word">
            {Array.from(word).map((ch) => {
              const i = idx++;
              return (
                <span key={i} className="hv2__ch" style={{ "--ch-i": i }}>
                  <span>{ch}</span>
                </span>
              );
            })}
          </span>
          {wi < words.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}

export default function WheelsPress({ onHoverLabel }) {
  const navigate = (to) => veilBus.navigate(to);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);

  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [webglFailed, setWebglFailed] = useState(false);
  const [stacked, setStacked] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [openProject, setOpenProject] = useState(false);
  const [turning, setTurning] = useState(false);

  const activeProject = PROJECTS[activeIndex] || PROJECTS[0];
  const fallbackArtUrl = useMemo(() => createProjectArtworkDataUrl(activeProject), [activeProject]);

  const pressApiRef = useRef({
    stepBy: () => {},
    toggleOpen: () => {},
  });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(Boolean(mq.matches));
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    if (reducedMotion || webglFailed) return;
    const stageEl = stageRef.current;
    const canvas = canvasRef.current;
    if (!stageEl || !canvas) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 16);
    camera.position.set(0, 0, 3.2);

    // Lighting aligned with Carter's single-lamp press setup
    const amb = new THREE.AmbientLight(0xffffff, 1.1);
    scene.add(amb);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(-1.6, 2.2, 2.8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x9bd2c8, 1.2);
    rimLight.position.set(2.2, -1.4, 1.8);
    scene.add(rimLight);

    const kCount = PROJECTS.length; // 6 projects
    const cardW = 0.7;
    const cardH = cardW / (16 / 9);
    const baseRadius = 1.14;
    const slotsAround = 8.4; // angular cadence around the drum perimeter
    const angleStep = (Math.PI * 2) / slotsAround;
    const fullTurn = kCount * angleStep;

    const leftWheel = new THREE.Group();
    const rightWheel = new THREE.Group();
    scene.add(leftWheel);
    scene.add(rightWheel);

    const textureLoader = new THREE.TextureLoader();
    const proofGeom = new THREE.PlaneGeometry(cardW, cardH, 24, 16);
    const ringGeom = new THREE.PlaneGeometry(cardW * 1.06, cardH * 1.09, 24, 16);

    const dieSide = 0.3;
    const dieShape = createRoundedRectShape(dieSide, dieSide, 0.028);
    const dieGeom = new THREE.ExtrudeGeometry(dieShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.007,
      bevelSegments: 4,
      curveSegments: 12,
    });
    dieGeom.center();
    const emblemPlane = new THREE.PlaneGeometry(dieSide * 0.88, dieSide * 0.88);

    const projectTextures = PROJECTS.map((proj) => {
      const artTex = textureLoader.load(createProjectArtworkDataUrl(proj));
      artTex.colorSpace = THREE.SRGBColorSpace;
      const depthTex = textureLoader.load(createProjectDepthDataUrl(proj));
      const plateTex = textureLoader.load(createPlateLogoDataUrl(proj));
      plateTex.colorSpace = THREE.SRGBColorSpace;
      return { artTex, depthTex, plateTex };
    });

    const proofCards = [];
    const dieCards = [];

    for (let s = 0; s < kCount; s++) {
      const proj = PROJECTS[s];
      const texPack = projectTextures[s];

      const cardMat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERT,
        fragmentShader: CARD_FRAG,
        transparent: true,
        uniforms: {
          uMap: { value: texPack.artTex },
          uDepth: { value: texPack.depthTex },
          uSize: { value: new THREE.Vector2(cardW, cardH) },
          uRadius: { value: 0.018 },
          uFocus: { value: s === 0 ? 1 : 0 },
          uFish: { value: 0.14 },
          uDim: { value: 0.22 },
          uHover: { value: 0 },
          uSheen: { value: 0.18 },
          uSheenK: { value: 12.0 },
          uDepthPar: { value: 0.032 },
          uPar: { value: new THREE.Vector2(0, 0) },
          uVel: { value: 0 },
          uBend: { value: 1.5 },
          uJerk: { value: 0 },
          uTrail: { value: 0.03 },
          uWarp: { value: 0.03 },
          uPush: { value: 0.03 },
          uRestWarp: { value: 0.01 },
          uTravelX: { value: 0 },
          uDrift: { value: 0.14 },
          uArc: { value: 0.022 },
          uShear: { value: 0.03 },
          uStir: { value: 0.012 },
          uStirT: { value: 0 },
          uHead: { value: 0 },
          uStirOn: { value: 0 },
          uTube: { value: 0 },
          uSpoke: { value: 0 },
          uLamp: { value: 0.34 },
          uPulse: { value: 0 },
        },
      });

      const proofMesh = new THREE.Mesh(proofGeom, cardMat);
      proofMesh.userData = { index: s };

      const ringMat = new THREE.ShaderMaterial({
        vertexShader: RING_VERT,
        fragmentShader: RING_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uSize: { value: new THREE.Vector2(cardW, cardH) },
          uHalf: { value: new THREE.Vector2(cardW * 0.51, cardH * 0.51) },
          uR: { value: 0.022 },
          uW: { value: 0.002 },
          uOn: { value: 0 },
          uHead: { value: 0 },
          uHead2: { value: 0 },
          uBase: { value: 0.15 },
          uCur: { value: 0.5 },
          uShine: { value: 0.28 },
          uVel: { value: 0 },
          uBend: { value: 1.5 },
          uJerk: { value: 0 },
          uTrail: { value: 0.03 },
          uWarp: { value: 0.03 },
          uPush: { value: 0.03 },
          uRestWarp: { value: 0.01 },
          uTravelX: { value: 0 },
          uFocus: { value: s === 0 ? 1 : 0 },
          uDrift: { value: 0.14 },
          uArc: { value: 0.022 },
          uShear: { value: 0.03 },
          uStir: { value: 0.012 },
          uStirT: { value: 0 },
          uStirOn: { value: 0 },
          uTube: { value: 0 },
          uColor: { value: new THREE.Color(proj.palette?.accent || "#ffffff") },
        },
      });
      const ringMesh = new THREE.Mesh(ringGeom, ringMat);
      ringMesh.position.z = 0.004;

      const proofHolder = new THREE.Group();
      proofHolder.add(proofMesh);
      proofHolder.add(ringMesh);
      leftWheel.add(proofHolder);
      proofCards.push({ holder: proofHolder, mesh: proofMesh, mat: cardMat, ringMat, index: s });

      // Beveled anodized dark chrome die body + metallic emblem face
      const dieBodyMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#222328"),
        metalness: 0.55,
        roughness: 0.28,
        clearcoat: 0.65,
        clearcoatRoughness: 0.22,
        iridescence: 0.75,
        iridescenceIOR: 1.4,
      });
      const dieFaceMat = new THREE.MeshBasicMaterial({
        map: texPack.plateTex,
        transparent: true,
      });

      const dieBody = new THREE.Mesh(dieGeom, dieBodyMat);
      const dieFace = new THREE.Mesh(emblemPlane, dieFaceMat);
      dieFace.position.z = 0.021;

      const dieHolder = new THREE.Group();
      dieHolder.add(dieBody);
      dieHolder.add(dieFace);
      dieHolder.userData = { index: s };
      rightWheel.add(dieHolder);
      dieCards.push({ holder: dieHolder, bodyMat: dieBodyMat, faceMat: dieFaceMat, index: s });
    }

    const state = {
      angle: 0,
      targetAngle: 0,
      vel: 0,
      prevVel: 0,
      jerk: 0,
      hoverScore: 0,
      openT: 0,
      openTarget: 0,
      pointerNDC: new THREE.Vector2(0, 0),
      smoothPar: new THREE.Vector2(0, 0),
      pointerDown: false,
      dragMoved: false,
      downX: 0,
      downY: 0,
      lastX: 0,
      lastY: 0,
      pulse: 0,
      head: 0,
      head2: 0,
      activeIdx: 0,
      isStacked: false,
      G: 1,
      viewU: 1,
      viewT: 1,
      wheelOffset: 1.0,
      wheelTimer: null,
      lastWheelAt: 0,
    };

    const raycaster = new THREE.Raycaster();

    const syncThemeColors = () => {
      const isDark = document.documentElement.getAttribute("data-theme") !== "light";
      dieCards.forEach(({ bodyMat }) => {
        bodyMat.color.set(isDark ? "#222328" : "#dfdeda");
      });
    };
    syncThemeColors();

    const themeObs = new MutationObserver(syncThemeColors);
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // Layout calculation mirrored closely from Carter's Ht() / jt()
    const layout = () => {
      const w = stageEl.clientWidth || window.innerWidth;
      const h = stageEl.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();

      const U = 2 * Math.tan((30 * Math.PI) / 360) * 3.2;
      const Tt = U * camera.aspect;
      state.viewU = U;
      state.viewT = Tt;

      const isStacked = camera.aspect < 1.2;
      state.isStacked = isStacked;
      setStacked(isStacked);

      const focusS = 1.56;
      const span = isStacked ? U : Tt;
      const cross = isStacked ? Tt : U;
      const fitCross = (cross * 0.88) / ((isStacked ? cardW : cardH) * focusS);
      const fitSpan = (span * 0.67) / (2 * baseRadius * 0.42 + (isStacked ? cardH : cardW) * focusS);
      const G = Math.min(1.05, fitCross, fitSpan);
      state.G = G;

      const R = baseRadius * G;
      const overlap = R * 0.42;
      state.wheelOffset = span / 2 - overlap + R;

      if (isStacked) {
        stageEl.classList.add("is-stacked");
        stageEl.style.setProperty("--nip", "0px");
        stageEl.style.setProperty("--nip-w", "84vw");
      } else {
        stageEl.classList.remove("is-stacked");
        stageEl.style.setProperty("--nip", "0px");
        stageEl.style.setProperty("--nip-w", `${Math.min(34, Math.max(24, camera.aspect * 18))}vw`);
      }
    };

    layout();
    window.addEventListener("resize", layout);

    const snapNearest = () => {
      const nearest = Math.round(state.targetAngle / angleStep);
      state.targetAngle = nearest * angleStep;
    };

    pressApiRef.current = {
      stepBy: (delta) => {
        state.openTarget = 0;
        setOpenProject(false);
        state.targetAngle -= delta * angleStep;
        state.pulse = 0.65;
      },
      toggleOpen: () => {
        const next = state.openTarget < 0.5 ? 1 : 0;
        state.openTarget = next;
        setOpenProject(next > 0.5);
        state.pulse = 1;
      },
    };

    const onVeilReveal = () => {
      state.angle -= angleStep * 0.65;
      state.vel = 0.035;
    };
    window.addEventListener("veil:reveal", onVeilReveal);

    const updateNDC = (clientX, clientY) => {
      const rect = stageEl.getBoundingClientRect();
      state.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      state.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e) => {
      if (e.target.closest(".hv2__ctarow, .hv2__info, a, button")) return;
      state.pointerDown = true;
      state.dragMoved = false;
      state.downX = e.clientX;
      state.downY = e.clientY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      stageEl.classList.add("is-grabbing");
      updateNDC(e.clientX, e.clientY);
    };

    const onPointerMove = (e) => {
      updateNDC(e.clientX, e.clientY);
      if (!state.pointerDown) return;
      const dx = e.clientX - state.lastX;
      const combined = (state.lastY - e.clientY) + dx;
      if (Math.hypot(e.clientX - state.downX, e.clientY - state.downY) > 6) {
        state.dragMoved = true;
      }
      state.targetAngle += (state.isStacked ? -dx : combined) * 0.0034;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
    };

    const onPointerUp = (e) => {
      if (!state.pointerDown) return;
      state.pointerDown = false;
      stageEl.classList.remove("is-grabbing");
      snapNearest();

      if (!state.dragMoved) {
        updateNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(state.pointerNDC, camera);
        const cardHits = raycaster.intersectObjects(proofCards.map((c) => c.mesh), false);
        const dieHits = raycaster.intersectObjects(dieCards.map((d) => d.holder), true);

        const hitObj = cardHits[0]?.object || dieHits[0]?.object;
        if (hitObj) {
          let obj = hitObj;
          while (obj && obj.userData?.index === undefined) obj = obj.parent;
          const hitIndex = obj?.userData?.index;
          if (typeof hitIndex === "number") {
            const currentNorm = ((Math.round(-state.targetAngle / angleStep) % kCount) + kCount) % kCount;
            let diff = hitIndex - currentNorm;
            if (diff > kCount / 2) diff -= kCount;
            if (diff < -kCount / 2) diff += kCount;
            if (diff === 0) {
              pressApiRef.current.toggleOpen();
            } else {
              pressApiRef.current.stepBy(diff);
            }
          }
        } else if (state.openTarget > 0.5) {
          state.openTarget = 0;
          setOpenProject(false);
        }
      }
    };

    // Original scroll trigger feel: notched tick steps + continuous trackpad glide with clean snap
    const onWheel = (e) => {
      if (e.ctrlKey) return;
      const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(raw) < 1) return;
      e.preventDefault();

      const now = performance.now();
      const dtWheel = now - state.lastWheelAt;
      state.lastWheelAt = now;

      state.openTarget = 0;
      setOpenProject(false);

      // Discrete mouse wheel step vs continuous trackpad sweep
      if (dtWheel > 45 && Math.abs(raw) >= 48) {
        const curSlot = Math.round(state.targetAngle / angleStep);
        state.targetAngle = (curSlot - Math.sign(raw)) * angleStep;
        return;
      }

      state.targetAngle -= raw * 0.0014;
      window.clearTimeout(state.wheelTimer);
      state.wheelTimer = window.setTimeout(snapNearest, 130);
    };

    stageEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    stageEl.addEventListener("wheel", onWheel, { passive: false });

    let raf = 0;
    let lastTime = performance.now();

    const animate = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Damped follow & critically damped detent settle
      const prevAngle = state.angle;
      const damp = 1 - Math.pow(0.0015, dt);
      state.angle += (state.targetAngle - state.angle) * damp;
      const instVel = (state.angle - prevAngle) / Math.max(0.001, dt * 60);
      state.vel += (instVel - state.vel) * 0.3;
      const accel = state.vel - state.prevVel;
      state.prevVel = state.vel;
      state.jerk += (Math.max(-1, Math.min(1, accel * 14)) - state.jerk) * 0.18;

      state.openT += (state.openTarget - state.openT) * 0.14;
      state.pulse *= Math.pow(0.08, dt);
      state.smoothPar.lerp(state.pointerNDC, 0.12);

      state.head = (state.head + dt * 0.16) % 1;
      state.head2 = (state.head2 + dt * 0.1) % 1;

      const nearestIndex = ((Math.round(-state.angle / angleStep) % kCount) + kCount) % kCount;
      if (nearestIndex !== state.activeIdx) {
        state.activeIdx = nearestIndex;
        setTurning(true);
        window.setTimeout(() => setTurning(false), 180);
        setActiveIndex(nearestIndex);
      }

      raycaster.setFromCamera(state.pointerNDC, camera);
      const hits = raycaster.intersectObjects(proofCards.map((c) => c.mesh), false);
      const hoveringCard = hits.length > 0 && !state.pointerDown;
      state.hoverScore += ((hoveringCard ? 1 : 0) - state.hoverScore) * 0.12;

      if (hoveringCard) {
        onHoverLabel?.(state.openT > 0.5 ? "CLOSE" : "INSPECT");
      } else if (!state.pointerDown) {
        onHoverLabel?.("");
      }

      const R = baseRadius * state.G;
      const off = state.wheelOffset;
      const openPush = state.openT * 0.22;

      if (state.isStacked) {
        leftWheel.position.set(0, off + openPush, 0);
        rightWheel.position.set(0, -off - openPush * 0.5, 0);
        leftWheel.rotation.set((12 * Math.PI) / 180, (-5 * Math.PI) / 180, -Math.PI / 2);
        rightWheel.rotation.set((-12 * Math.PI) / 180, (-5 * Math.PI) / 180, -Math.PI / 2);
      } else {
        leftWheel.position.set(-off + openPush * 1.15, 0, state.openT * 0.35);
        rightWheel.position.set(off + openPush * 0.9, 0, -state.openT * 0.1);
        leftWheel.rotation.set((-5 * Math.PI) / 180, ((14 * Math.PI) / 180) * (1 - state.openT * 0.65), 0);
        rightWheel.rotation.set((-5 * Math.PI) / 180, (-14 * Math.PI) / 180, 0);
      }

      // Position proof cards around radial rim (using strictly wrapped spoke angle r!)
      proofCards.forEach((item, s) => {
        const r = wrapAngle(s * angleStep + state.angle, fullTurn);
        const focusRaw = Math.max(0, 1 - Math.abs(r) / angleStep);
        const focus = focusRaw * focusRaw * (3 - 2 * focusRaw);

        item.holder.visible = Math.abs(r) < Math.PI * 0.72;
        if (!item.holder.visible) return;

        // Radial coordinate in wheel plane: at r=0, (cos=1, sin=0) -> inner side facing viewer
        item.holder.position.set(Math.cos(r) * R, Math.sin(r) * R, focus * 0.06 * state.G);

        // Tangential spoke rotation (plus +90deg on stacked mode so artwork remains upright!)
        const stackUpright = state.isStacked ? Math.PI / 2 : 0;
        const rotX = -state.smoothPar.y * 0.12 * state.hoverScore * focus;
        const rotY = state.smoothPar.x * 0.12 * state.hoverScore * focus;
        item.holder.rotation.set(
          state.isStacked ? -rotY : rotX,
          state.isStacked ? rotX : rotY,
          r + stackUpright
        );

        const scale = (0.9 + (1.56 - 0.9) * focus) * state.G * (1 + state.openT * focus * 0.16);
        item.holder.scale.setScalar(scale);

        const u = item.mat.uniforms;
        u.uFocus.value = focus;
        u.uHover.value = focus * (0.25 + state.hoverScore * 0.75 + state.openT * 0.5);
        u.uPar.value.copy(state.smoothPar);
        u.uVel.value = state.vel;
        u.uJerk.value = state.jerk;
        u.uStirT.value = now * 0.0014;
        u.uHead.value = state.head;
        u.uStirOn.value = focus;
        u.uTube.value = state.hoverScore * focus * 0.014;
        u.uPulse.value = state.pulse * focus;
        u.uSpoke.value = r;
        u.uTravelX.value = state.isStacked ? 1 : 0;
        u.uDrift.value = state.isStacked ? 0 : 0.14 * (1 - state.openT * 0.7);

        const ru = item.ringMat.uniforms;
        ru.uOn.value = focus * (0.35 + state.hoverScore * 0.65 + state.openT * 0.5);
        ru.uHead.value = state.head;
        ru.uHead2.value = state.head2;
        ru.uFocus.value = focus;
        ru.uVel.value = state.vel;
        ru.uTravelX.value = state.isStacked ? 1 : 0;
        ru.uStirT.value = now * 0.0014;
        ru.uStirOn.value = focus;
      });

      // Right wheel die plates gear-meshed at angle (PI - r)
      dieCards.forEach((item, s) => {
        const r = wrapAngle(s * angleStep + state.angle, fullTurn);
        const focusRaw = Math.max(0, 1 - Math.abs(r) / angleStep);
        const focus = focusRaw * focusRaw * (3 - 2 * focusRaw);

        item.holder.visible = Math.abs(r) < Math.PI * 0.72;
        if (!item.holder.visible) return;

        const rDie = Math.PI - r;
        const nipPull = focus * 0.05 * state.G * (1 - state.openT);
        item.holder.position.set(
          Math.cos(rDie) * R - nipPull,
          Math.sin(rDie) * R,
          focus * 0.05 * state.G
        );

        const stackUpright = state.isStacked ? Math.PI / 2 : 0;
        item.holder.rotation.set(
          state.smoothPar.y * 0.14 * focus,
          state.smoothPar.x * 0.22 * focus,
          -r + stackUpright
        );
        const scale = (0.85 + 0.56 * focus) * state.G;
        item.holder.scale.setScalar(scale);
      });

      renderer.render(scene, camera);
      raf = window.requestAnimationFrame(animate);
    };

    raf = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(state.wheelTimer);
      window.removeEventListener("resize", layout);
      stageEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      stageEl.removeEventListener("wheel", onWheel);
      window.removeEventListener("veil:reveal", onVeilReveal);
      themeObs.disconnect();
      onHoverLabel?.("");

      proofGeom.dispose();
      ringGeom.dispose();
      dieGeom.dispose();
      emblemPlane.dispose();
      projectTextures.forEach(({ artTex, depthTex, plateTex }) => {
        artTex.dispose();
        depthTex.dispose();
        plateTex.dispose();
      });
      proofCards.forEach(({ mat, ringMat }) => {
        mat.dispose();
        ringMat.dispose();
      });
      dieCards.forEach(({ bodyMat, faceMat }) => {
        bodyMat.dispose();
        faceMat.dispose();
      });
      renderer.dispose();
    };
  }, [reducedMotion, webglFailed, onHoverLabel]);

  const handleStageKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      pressApiRef.current.stepBy(1);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      pressApiRef.current.stepBy(-1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      navigate(`/projects/${activeProject.slug}`);
    }
  };

  const showStage = !reducedMotion && !webglFailed;

  return (
    <section className="hv2" aria-label="Featured engineering projects">
      {showStage && (
        <div
          ref={stageRef}
          className={`hv2__stage ${openProject ? "is-open" : ""} ${stacked ? "is-stacked" : ""}`}
          tabIndex={0}
          role="region"
          aria-roledescription="Interactive 3D project press"
          aria-label="Project showcase wheel — drag, scroll, or use arrow keys to turn the press"
          onKeyDown={handleStageKeyDown}
          data-cursor="DRAG · SCROLL"
        >
          <canvas ref={canvasRef} className="hv2__canvas" aria-hidden="true" />

          <div className="hv2__center">
            <div className="hv2__line">
              <p className="hv2__eyebrow text-mono-label">
                <SplitDrumText
                  text={`N°0${activeIndex + 1} / 0${PROJECTS.length}`}
                  turning={turning}
                />
              </p>
            </div>

            <div className="hv2__line hv2__line--title">
              <h1 className="hv2__title">
                <SplitDrumText text={activeProject.name} turning={turning} />
              </h1>
            </div>

            <div className="hv2__line hv2__line--chips">
              <div className="hv2__chips">
                <span className="chip text-tag">{activeProject.collab}</span>
                <span className="chip text-tag">{activeProject.year}</span>
              </div>
            </div>

            <div className="hv2__line hv2__line--cta">
              <div className="hv2__ctarow">
                <Link
                  to={`/projects/${activeProject.slug}`}
                  className="btn btn--solid text-body-sm"
                  data-cursor="OPEN"
                >
                  <RollText text="View project" />
                </Link>
              </div>
            </div>
          </div>

          <div className="hv2__info">
            <button
              type="button"
              className="hv2__infobtn"
              aria-label="Wheel press controls hint"
              onClick={() => pressApiRef.current.stepBy(1)}
            >
              i
            </button>
            <span className="hv2__infotxt text-mono-label">
              Scroll, drag, or arrow keys · Click info to step
            </span>
          </div>
        </div>
      )}

      {/* Classic accessible index (shown under reduced motion or WebGL fallback, hidden when 3D press runs) */}
      <div className="hv2__classic container" hidden={showStage}>
        <Link to={`/projects/${activeProject.slug}`} className="hv2__fallback-card">
          <img src={fallbackArtUrl} alt={`${activeProject.name} preview`} className="u-cover" />
        </Link>

        <SectionLabel>Selected work</SectionLabel>
        <h2 className="hv2__classic-title">Engineering &amp; AI systems index</h2>

        <ul className="hv2__list">
          {PROJECTS.map((project, idx) => (
            <li key={project.slug}>
              <Link
                to={`/projects/${project.slug}`}
                className="row row--link"
                data-cursor="OPEN"
              >
                <span className="hv2__row-meta">0{idx + 1}</span>
                <span className="row__label text-body">
                  <AnimatedLetters text={project.name} mode="roll" />
                </span>
                <span className="row__note text-caption">{project.category}</span>
                <span className="row__line" aria-hidden="true" />
                <span className="row__tags">
                  <span className="chip row__tag text-tag">{project.collab}</span>
                  <span className="chip row__tag text-tag">{project.year}</span>
                </span>
                <span className="row__link linkcircle" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M7 17 17 7M7 7h10v10" />
                  </svg>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
