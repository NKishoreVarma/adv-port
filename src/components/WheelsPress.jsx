import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import * as THREE from "three";
import { PROJECTS } from "../data/projects";
import {
  createPlateLogoDataUrl,
  createProjectArtworkDataUrl,
  createProjectDepthDataUrl,
} from "../utils/projectArtwork";
import { ArrowRoll, RollText, SectionLabel } from "./Primitives";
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
    p.z += sin(uv.x * PI * 1.6 + uVel * 5.0) * sin(uv.y * PI) * w * 0.85;
    p.z += sin(uv.y * PI) * w * 0.65;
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
  uniform float uReveal;
  uniform float uSpoke;
  uniform float uLamp;
  uniform float uPulse;
  uniform vec3 uPaper;
  uniform vec3 uInk;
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

    float blur = abs(uVel) * 0.012 + (1.0 - uFocus) * 0.002;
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
    col += vec3(1.0) * spec * uSheen * uHover * 0.85;

    // Cylinder lamp falloff & traveler construction-grid crossfade
    float lampShade = 1.0 - uLamp * (1.0 - clamp(cos(uSpoke), 0.0, 1.0));
    float hier = mix(1.0 - uDim, 1.0, uFocus);
    col = mix(uPaper, col * lampShade, hier * uReveal);

    // Architectural wireframe grid for off-focus traveler sheets (matches Carter reference)
    float gridFade = (1.0 - smoothstep(0.18, 0.72, uFocus)) * uReveal;
    float wireAlpha = 1.0;
    if (gridFade > 0.01) {
      vec2 gp = vUv * vec2(12.0, 7.0);
      vec2 gf = abs(fract(gp - 0.5) - 0.5) / max(fwidth(gp), vec2(0.001));
      float gLine = 1.0 - min(min(gf.x, gf.y), 1.0);
      float outerLine = 1.0 - smoothstep(0.0, aa * 2.2, abs(dist));
      float wire = max(gLine * 0.45, outerLine * 0.75);
      vec3 gridCol = mix(uPaper, uInk, wire * 0.65);
      col = mix(col, gridCol, gridFade);
      wireAlpha = mix(1.0, max(wire * 0.85, 0.06), gridFade);
    }

    // Subtle film tooth
    col += (hash(vUv * 512.0) - 0.5) * 0.025;

    // Hairline border inside card edge
    float border = smoothstep(-aa * 2.0, 0.0, dist) * (1.0 - smoothstep(0.0, aa, dist));
    col = mix(col, mix(uPaper, uInk, 0.35), border * 0.55);

    gl_FragColor = vec4(col, shape * wireAlpha * uReveal);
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
  const navigate = useNavigate();
  const stageRef = useRef(null);
  const canvasRef = useRef(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [stacked, setStacked] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [openProject, setOpenProject] = useState(false);
  const [turning, setTurning] = useState(false);

  const activeProject = PROJECTS[activeIndex] || PROJECTS[0];

  // Store procedural preview data URLs for fallback & classic row view
  const fallbackArtUrl = useMemo(() => createProjectArtworkDataUrl(activeProject), [activeProject]);

  // Ref-bridged physics state for imperative wheel stepping from buttons / keys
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

  // Main Three.js Two-Wheel Press effect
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
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 25);
    camera.position.set(0, 0, 3.2);

    // Subtle metallic studio lighting for the right die plates
    const amb = new THREE.AmbientLight(0xffffff, 1.3);
    scene.add(amb);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(2.2, 2.6, 3.4);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xaad0c8, 1.1);
    rimLight.position.set(-2.5, -1.5, 2.0);
    scene.add(rimLight);

    const cardW = 0.72;
    const cardH = cardW / (16 / 9);
    const slots = 9;
    const wheelRadius = 1.14;
    const angleStep = (Math.PI * 2) / slots;

    const leftWheel = new THREE.Group();
    const rightWheel = new THREE.Group();
    scene.add(leftWheel);
    scene.add(rightWheel);

    const textureLoader = new THREE.TextureLoader();
    const proofGeom = new THREE.PlaneGeometry(cardW, cardH, 24, 16);
    const ringGeom = new THREE.PlaneGeometry(cardW * 1.06, cardH * 1.09, 24, 16);

    const dieSide = 0.31;
    const dieShape = createRoundedRectShape(dieSide, dieSide, 0.045);
    const dieGeom = new THREE.ExtrudeGeometry(dieShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 4,
      curveSegments: 12,
    });
    dieGeom.center();
    const emblemPlane = new THREE.PlaneGeometry(dieSide * 0.78, dieSide * 0.78);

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
    const ringUniformsList = [];

    const readThemeColors = () => {
      const cs = getComputedStyle(document.documentElement);
      const paperHex = cs.getPropertyValue("--paper").trim() || "#1e1e1e";
      const inkHex = cs.getPropertyValue("--ink").trim() || "#f7f7f7";
      const isDark = document.documentElement.getAttribute("data-theme") !== "light";
      return {
        paper: new THREE.Color(paperHex),
        ink: new THREE.Color(inkHex),
        isDark,
      };
    };

    const initialColors = readThemeColors();

    for (let s = 0; s < slots; s++) {
      const projIndex = s % PROJECTS.length;
      const proj = PROJECTS[projIndex];
      const texPack = projectTextures[projIndex];

      // Proof card shader material
      const cardMat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERT,
        fragmentShader: CARD_FRAG,
        transparent: true,
        uniforms: {
          uMap: { value: texPack.artTex },
          uDepth: { value: texPack.depthTex },
          uSize: { value: new THREE.Vector2(cardW, cardH) },
          uRadius: { value: 0.022 },
          uFocus: { value: s === 0 ? 1 : 0 },
          uFish: { value: 0.14 },
          uDim: { value: 0.24 },
          uHover: { value: 0 },
          uSheen: { value: 0.14 },
          uSheenK: { value: 12.0 },
          uDepthPar: { value: 0.032 },
          uPar: { value: new THREE.Vector2(0, 0) },
          uVel: { value: 0 },
          uBend: { value: 1.4 },
          uJerk: { value: 0 },
          uTrail: { value: 0.55 },
          uWarp: { value: 0.45 },
          uPush: { value: 0.45 },
          uRestWarp: { value: 0.05 },
          uTravelX: { value: 0 },
          uDrift: { value: 0.08 },
          uArc: { value: 0.022 },
          uShear: { value: 0.25 },
          uStir: { value: 0.012 },
          uStirT: { value: 0 },
          uHead: { value: 0 },
          uStirOn: { value: 0 },
          uTube: { value: 0 },
          uReveal: { value: 1 },
          uSpoke: { value: s * angleStep },
          uLamp: { value: 0.34 },
          uPulse: { value: 0 },
          uPaper: { value: initialColors.paper.clone() },
          uInk: { value: initialColors.ink.clone() },
        },
      });

      const proofMesh = new THREE.Mesh(proofGeom, cardMat);
      proofMesh.userData = { slot: s, projectIndex: projIndex };

      const ringMat = new THREE.ShaderMaterial({
        vertexShader: RING_VERT,
        fragmentShader: RING_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uSize: { value: new THREE.Vector2(cardW, cardH) },
          uHalf: { value: new THREE.Vector2(cardW * 0.51, cardH * 0.51) },
          uR: { value: 0.026 },
          uW: { value: 0.0022 },
          uOn: { value: 0 },
          uHead: { value: 0 },
          uHead2: { value: 0 },
          uBase: { value: 0.14 },
          uCur: { value: 0.5 },
          uShine: { value: 0.25 },
          uVel: { value: 0 },
          uBend: { value: 1.4 },
          uJerk: { value: 0 },
          uTrail: { value: 0.55 },
          uWarp: { value: 0.45 },
          uPush: { value: 0.45 },
          uRestWarp: { value: 0.05 },
          uTravelX: { value: 0 },
          uFocus: { value: s === 0 ? 1 : 0 },
          uDrift: { value: 0.08 },
          uArc: { value: 0.022 },
          uShear: { value: 0.25 },
          uStir: { value: 0.012 },
          uStirT: { value: 0 },
          uStirOn: { value: 0 },
          uTube: { value: 0 },
          uColor: { value: new THREE.Color(proj.palette?.accent || "#6aafa0") },
        },
      });
      const ringMesh = new THREE.Mesh(ringGeom, ringMat);
      ringMesh.position.z = 0.004;

      const proofHolder = new THREE.Group();
      proofHolder.add(proofMesh);
      proofHolder.add(ringMesh);
      leftWheel.add(proofHolder);

      proofCards.push({ holder: proofHolder, mesh: proofMesh, mat: cardMat, ringMat, slot: s });
      ringUniformsList.push(ringMat.uniforms);

      // Right wheel: 3D beveled die-cut metallic slab + printed face
      const dieBodyMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(initialColors.isDark ? "#232325" : "#efeee9"),
        metalness: 0.45,
        roughness: 0.38,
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
      dieHolder.userData = { slot: s, projectIndex: projIndex };
      rightWheel.add(dieHolder);
      dieCards.push({ holder: dieHolder, bodyMat: dieBodyMat, faceMat: dieFaceMat, slot: s });
    }

    // Physics state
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
      curPerim: 0.25,
      centeredSlot: 0,
      isStacked: false,
      wheelSpread: 1.05,
      wheelTiltY: (14 * Math.PI) / 180,
      wheelTiltX: (-5 * Math.PI) / 180,
      lurchV: 0,
      wheelAcc: 0,
      wheelTimer: null,
    };

    const raycaster = new THREE.Raycaster();

    const syncThemeColors = () => {
      const c = readThemeColors();
      proofCards.forEach(({ mat }) => {
        mat.uniforms.uPaper.value.copy(c.paper);
        mat.uniforms.uInk.value.copy(c.ink);
      });
      dieCards.forEach(({ bodyMat }) => {
        bodyMat.color.set(c.isDark ? "#232325" : "#efeee9");
      });
    };

    const themeObs = new MutationObserver(syncThemeColors);
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // Resize & responsive stacked vs side-by-side layout
    const layout = () => {
      const w = stageEl.clientWidth || window.innerWidth;
      const h = stageEl.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      const aspect = w / Math.max(1, h);
      const nextStacked = aspect < 1.22;
      state.isStacked = nextStacked;
      setStacked(nextStacked);

      if (nextStacked) {
        stageEl.classList.add("is-stacked");
        state.wheelSpread = 0.88;
        stageEl.style.setProperty("--nip", "0px");
        stageEl.style.setProperty("--nip-w", "82vw");
      } else {
        stageEl.classList.remove("is-stacked");
        const spread = Math.max(0.88, Math.min(1.16, aspect * 0.62));
        state.wheelSpread = spread;
        stageEl.style.setProperty("--nip", "0px");
        stageEl.style.setProperty("--nip-w", `${Math.min(34, Math.max(24, aspect * 18))}vw`);
      }
    };

    layout();
    window.addEventListener("resize", layout);

    // Expose step & open controls
    const snapNearest = () => {
      const nearest = Math.round(state.targetAngle / angleStep);
      state.targetAngle = nearest * angleStep;
    };

    pressApiRef.current = {
      stepBy: (delta) => {
        state.openTarget = 0;
        setOpenProject(false);
        state.targetAngle -= delta * angleStep;
        state.pulse = 0.6;
      },
      toggleOpen: () => {
        const next = state.openTarget < 0.5 ? 1 : 0;
        state.openTarget = next;
        setOpenProject(next > 0.5);
        state.pulse = 1;
      },
    };

    const onVeilReveal = () => {
      state.angle -= 0.42;
      state.vel = 0.04;
    };
    window.addEventListener("veil:reveal", onVeilReveal);

    const updateNDC = (clientX, clientY) => {
      const rect = stageEl.getBoundingClientRect();
      state.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      state.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e) => {
      if (e.target.closest(".hv2__ctarow, .hv2__hint, a, button")) return;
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
      const dy = e.clientY - state.lastY;
      const delta = state.isStacked ? -dx * 0.004 : dy * 0.004;
      if (Math.hypot(e.clientX - state.downX, e.clientY - state.downY) > 6) {
        state.dragMoved = true;
      }
      state.targetAngle += delta;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
    };

    const onPointerUp = (e) => {
      if (!state.pointerDown) return;
      state.pointerDown = false;
      stageEl.classList.remove("is-grabbing");
      snapNearest();

      if (!state.dragMoved) {
        // Raycast against proof cards & dies
        updateNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(state.pointerNDC, camera);
        const cardHits = raycaster.intersectObjects(proofCards.map((c) => c.mesh), false);
        const dieHits = raycaster.intersectObjects(dieCards.map((d) => d.holder), true);

        const hitObj = cardHits[0]?.object || dieHits[0]?.object;
        if (hitObj) {
          let obj = hitObj;
          while (obj && obj.userData?.slot === undefined) obj = obj.parent;
          const hitSlot = obj?.userData?.slot;
          if (typeof hitSlot === "number") {
            const currentNorm = ((Math.round(-state.targetAngle / angleStep) % slots) + slots) % slots;
            let diff = hitSlot - currentNorm;
            if (diff > slots / 2) diff -= slots;
            if (diff < -slots / 2) diff += slots;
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

    const onWheel = (e) => {
      // Allow regular vertical scroll once near bottom or if modifier pressed, otherwise spin wheel when user scrolls at top hero
      if (Math.abs(e.deltaY) < 2 && Math.abs(e.deltaX) < 2) return;
      const atTop = window.scrollY < 40;
      if (!atTop) return;

      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      // If user scrolls strongly down on the first card? No: spin wheel smoothly unless Shift or classic section
      e.preventDefault();
      state.openTarget = 0;
      setOpenProject(false);
      state.targetAngle -= delta * 0.0014;
      window.clearTimeout(state.wheelTimer);
      state.wheelTimer = window.setTimeout(snapNearest, 140);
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

      const prevAngle = state.angle;
      const dampFactor = 1 - Math.pow(0.0018, dt);
      state.angle += (state.targetAngle - state.angle) * dampFactor;
      const instVel = (state.angle - prevAngle) / Math.max(0.001, dt * 60);
      state.vel += (instVel - state.vel) * 0.35;
      const accel = state.vel - state.prevVel;
      state.prevVel = state.vel;
      state.jerk += (Math.max(-1, Math.min(1, accel * 14)) - state.jerk) * 0.18;

      state.openT += (state.openTarget - state.openT) * 0.14;
      state.pulse *= Math.pow(0.08, dt);
      state.smoothPar.lerp(state.pointerNDC, 0.12);

      // Orbiting ring glints
      state.head = (state.head + dt * 0.16) % 1;
      state.head2 = (state.head2 + dt * 0.1) % 1;

      // Active slot index
      const nearestIndex = Math.round(-state.angle / angleStep);
      const normSlot = ((nearestIndex % slots) + slots) % slots;
      if (normSlot !== state.centeredSlot) {
        state.centeredSlot = normSlot;
        const projIdx = normSlot % PROJECTS.length;
        setTurning(true);
        window.setTimeout(() => setTurning(false), 180);
        setActiveIndex(projIdx);
      }

      // Hover raycast on active proof
      raycaster.setFromCamera(state.pointerNDC, camera);
      const hits = raycaster.intersectObjects(proofCards.map((c) => c.mesh), false);
      const hoveringCard = hits.length > 0 && !state.pointerDown;
      state.hoverScore += ((hoveringCard ? 1 : 0) - state.hoverScore) * 0.12;

      if (hoveringCard) {
        onHoverLabel?.(state.openT > 0.5 ? "CLOSE" : "INSPECT");
      } else if (!state.pointerDown) {
        onHoverLabel?.("");
      }

      // Position two wheels in 3D space (side-by-side on landscape, stacked upright on portrait)
      const spread = state.wheelSpread;
      if (state.isStacked) {
        leftWheel.position.set(0, spread * 0.86 - state.openT * 0.2, 0);
        rightWheel.position.set(0, -spread * 0.92 - state.openT * 0.1, 0);
        leftWheel.rotation.set(0.06, 0, 0);
        rightWheel.rotation.set(-0.06, 0, 0);
      } else {
        leftWheel.position.set(-spread * (1 - state.openT * 0.24), 0, state.openT * 0.45);
        rightWheel.position.set(spread * (1 + state.openT * 0.35), 0, -state.openT * 0.15);
        leftWheel.rotation.set(state.wheelTiltX, state.wheelTiltY * (1 - state.openT * 0.7), 0);
        rightWheel.rotation.set(-state.wheelTiltX, -state.wheelTiltY * (1 + state.openT * 0.2), 0);
      }

      // Place each spoke around the cylinder perimeter
      proofCards.forEach((item, s) => {
        const theta = state.angle + s * angleStep;
        const distFromFront = Math.abs(Math.atan2(Math.sin(theta), Math.cos(theta)));
        const focus = Math.max(0, 1 - distFromFront / (angleStep * 0.75));
        const smoothFocus = focus * focus * (3 - 2 * focus);

        if (state.isStacked) {
          const rStack = wheelRadius * 1.48;
          const x = Math.sin(theta) * rStack;
          const z = Math.cos(theta) * rStack - rStack;
          item.holder.position.set(x, 0, z);
          item.holder.rotation.set(state.smoothPar.y * 0.05 * smoothFocus, -theta * 0.68, 0);
        } else {
          const y = Math.sin(theta) * wheelRadius;
          const z = Math.cos(theta) * wheelRadius - wheelRadius;
          item.holder.position.set(0, y, z);
          item.holder.rotation.set(-theta * 0.88, state.smoothPar.x * 0.08 * smoothFocus, 0);
        }

        const scale = state.isStacked
          ? 0.78 + smoothFocus * (0.48 + state.openT * 0.14)
          : 1 + smoothFocus * (0.58 + state.openT * 0.22);
        item.holder.scale.setScalar(scale);

        const u = item.mat.uniforms;
        u.uFocus.value = smoothFocus;
        u.uHover.value = smoothFocus * (0.25 + state.hoverScore * 0.75 + state.openT * 0.5);
        u.uPar.value.copy(state.smoothPar);
        u.uVel.value = state.vel;
        u.uJerk.value = state.jerk;
        u.uStirT.value = now * 0.0014;
        u.uHead.value = state.head;
        u.uStirOn.value = smoothFocus;
        u.uTube.value = state.hoverScore * smoothFocus * 0.014;
        u.uPulse.value = state.pulse * smoothFocus;
        u.uSpoke.value = theta;
        u.uTravelX.value = state.isStacked ? 1 : 0;
        u.uDrift.value = state.isStacked ? 0 : 0.08;

        const ru = item.ringMat.uniforms;
        ru.uOn.value = smoothFocus * (0.35 + state.hoverScore * 0.65 + state.openT * 0.5);
        ru.uHead.value = state.head;
        ru.uHead2.value = state.head2;
        ru.uFocus.value = smoothFocus;
        ru.uVel.value = state.vel;
        ru.uTravelX.value = state.isStacked ? 1 : 0;
        ru.uStirT.value = now * 0.0014;
        ru.uStirOn.value = smoothFocus;
      });

      dieCards.forEach((item, s) => {
        const theta = -state.angle - s * angleStep;
        const distFromFront = Math.abs(Math.atan2(Math.sin(theta), Math.cos(theta)));
        const focus = Math.max(0, 1 - distFromFront / (angleStep * 0.75));
        const smoothFocus = focus * focus * (3 - 2 * focus);

        if (state.isStacked) {
          const rStack = wheelRadius * 1.48;
          const x = Math.sin(theta) * rStack;
          const z = Math.cos(theta) * rStack - rStack;
          item.holder.position.set(x, 0, z);
          item.holder.rotation.set(state.smoothPar.y * 0.12 * smoothFocus, -theta * 0.65, 0);
          item.holder.scale.setScalar(0.84 + smoothFocus * 0.42);
        } else {
          const y = Math.sin(theta) * wheelRadius * 0.92;
          const z = Math.cos(theta) * wheelRadius * 0.92 - wheelRadius * 0.92;
          item.holder.position.set(0, y, z);
          item.holder.rotation.set(
            -theta * 0.85 + state.smoothPar.y * 0.14 * smoothFocus,
            state.smoothPar.x * 0.22 * smoothFocus,
            0
          );
          item.holder.scale.setScalar(0.88 + smoothFocus * 0.44);
        }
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
          aria-label="Project showcase wheel — use arrow keys or scroll to cycle projects"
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
              <p className="hv2__tagline">{activeProject.category}</p>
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
                  <ArrowRoll direction="up-right" />
                </Link>
              </div>
            </div>
          </div>

          <div className="hv2__hint text-mono-label">
            <button
              type="button"
              className="hv2__navbtn"
              onClick={() => pressApiRef.current.stepBy(-1)}
              aria-label="Previous project"
            >
              ↑ Prev
            </button>
            <span>Drag / Scroll press</span>
            <button
              type="button"
              className="hv2__navbtn"
              onClick={() => pressApiRef.current.stepBy(1)}
              aria-label="Next project"
            >
              Next ↓
            </button>
          </div>
        </div>
      )}

      {/* Classic accessible index (primary view under reduced-motion or fallback, and right below press on scroll) */}
      <div className={`hv2__classic container ${!showStage ? "hv2__classic--standalone" : ""}`}>
        {!showStage && (
          <Link to={`/projects/${activeProject.slug}`} className="hv2__fallback-card">
            <img src={fallbackArtUrl} alt={`${activeProject.name} preview`} className="u-cover" />
          </Link>
        )}

        <div className="hv2__classic-head">
          <div>
            <SectionLabel>Selected work</SectionLabel>
            <h2 className="hv2__classic-title">Engineering &amp; AI systems index</h2>
          </div>
          <span className="text-mono-label u-muted">01 — 0{PROJECTS.length} · Kishore Varma</span>
        </div>

        <ul className="hv2__list">
          {PROJECTS.map((project, idx) => (
            <li key={project.slug}>
              <Link
                to={`/projects/${project.slug}`}
                className="row row--link"
                data-cursor="OPEN"
              >
                <span className="hv2__row-meta">0{idx + 1}</span>
                <span className="row__label text-body">{project.name}</span>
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
