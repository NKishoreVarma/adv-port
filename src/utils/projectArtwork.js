// Rich procedural 3D-lit artwork, relief depth maps, and chrome/iridescent die plates

const artCache = new Map();
const depthCache = new Map();
const plateCache = new Map();
const labCache = new Map();

function drawStudioBackdrop(ctx, w, h, topCol, midCol, botCol, glowCol, cx = 0.5, cy = 0.48) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, topCol);
  sky.addColorStop(0.58, midCol);
  sky.addColorStop(1, botCol);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const baseGlow = glowCol.slice(0, 7);
  const bloom = ctx.createRadialGradient(w * cx, h * cy, 10, w * cx, h * cy, w * 0.58);
  bloom.addColorStop(0, glowCol);
  bloom.addColorStop(0.55, `${baseGlow}44`);
  bloom.addColorStop(1, "transparent");
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, w, h);
}

function drawSphere3D(ctx, x, y, r, lightCol, midCol, darkCol, shadow = true) {
  if (shadow) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.beginPath();
    ctx.ellipse(x + r * 0.14, y + r * 0.96, r * 0.95, r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const g = ctx.createRadialGradient(x - r * 0.34, y - r * 0.36, r * 0.08, x, y, r);
  g.addColorStop(0, lightCol);
  g.addColorStop(0.52, midCol);
  g.addColorStop(1, darkCol);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawExtrudedSlab(ctx, x, y, w, h, r, topCol, edgeCol, strokeCol) {
  ctx.save();
  // Cast shadow
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.roundRect(x + 14, y + 22, w, h, r);
  ctx.fill();

  // Bevel depth edge
  ctx.fillStyle = edgeCol;
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 8, w, h, r);
  ctx.fill();

  // Top glossy face
  const face = ctx.createLinearGradient(x, y, x + w, y + h);
  face.addColorStop(0, topCol);
  face.addColorStop(1, edgeCol);
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();

  if (strokeCol) {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

function addFineTooth(ctx, w, h, amount = 14) {
  ctx.save();
  for (let i = 0; i < 3200; i++) {
    const px = ((i * 7919) % 10007) / 10007 * w;
    const py = ((i * 6271) % 9973) / 9973 * h;
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${amount / 255})` : `rgba(0,0,0,${amount / 255})`;
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.restore();
}

export function createProjectArtworkDataUrl(project) {
  if (artCache.has(project.slug)) return artCache.get(project.slug);
  const w = 1280;
  const h = 720;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  if (project.slug === "flow") {
    // Sunlit jade/mint dimensional operational graph studio diorama
    drawStudioBackdrop(ctx, w, h, "#0e231f", "#183931", "#0c1714", "#6aafa0cc", 0.5, 0.45);
    // Studio horizon stage floor
    const floor = ctx.createLinearGradient(0, h * 0.62, 0, h);
    floor.addColorStop(0, "#193a32");
    floor.addColorStop(1, "#0a1311");
    ctx.fillStyle = floor;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.92, w * 0.72, h * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted glassmorphic query card slabs flanking central glowing prism core
    drawExtrudedSlab(ctx, 180, 210, 270, 220, 22, "rgba(170,225,212,0.22)", "rgba(38,80,70,0.6)", "rgba(216,245,238,0.45)");
    drawExtrudedSlab(ctx, 830, 200, 270, 220, 22, "rgba(170,225,212,0.22)", "rgba(38,80,70,0.6)", "rgba(216,245,238,0.45)");

    // Illuminated HNSW constellation struts
    const nodes = [
      [315, 320, 22], [470, 210, 26], [810, 215, 24],
      [965, 310, 22], [790, 485, 25], [490, 480, 25],
    ];
    ctx.strokeStyle = "rgba(195, 248, 236, 0.55)";
    ctx.lineWidth = 3;
    nodes.forEach(([nx, ny]) => {
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.48);
      ctx.lineTo(nx, ny);
      ctx.stroke();
    });
    nodes.forEach(([nx, ny, nr]) => {
      drawSphere3D(ctx, nx, ny, nr, "#ecfffb", "#6aafa0", "#173c34");
    });
    // Hero core glass sphere
    drawSphere3D(ctx, w * 0.5, h * 0.48, 84, "#ffffff", "#7dd4c0", "#1a4a3f");
    // Orbiting glass halo
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.48, 138, 42, -0.22, 0, Math.PI * 2);
    ctx.stroke();
  } else if (project.slug === "mikey") {
    // Tactile macOS coral & brushed aluminum hardware bar in warm studio light
    drawStudioBackdrop(ctx, w, h, "#2d1a16", "#3d221c", "#140d0c", "#f38060cc", 0.52, 0.46);
    // Frosted aluminum macOS dock bar
    drawExtrudedSlab(ctx, 210, 220, 860, 270, 38, "#f0ece8", "#8b8580", "rgba(255,255,255,0.75)");
    // Three glowing tactile switches inside bar
    drawExtrudedSlab(ctx, 265, 268, 220, 174, 24, "#ff8764", "#a83c20", "rgba(255,230,220,0.6)");
    drawExtrudedSlab(ctx, 530, 268, 220, 174, 24, "#2b2b2e", "#141416", "rgba(255,255,255,0.25)");
    drawExtrudedSlab(ctx, 795, 268, 220, 174, 24, "#74c2b2", "#2e6d61", "rgba(230,255,248,0.6)");
    // Floating key indicator spheres
    drawSphere3D(ctx, 375, 355, 34, "#fff4ef", "#ff7750", "#7c2610", false);
    drawSphere3D(ctx, 640, 355, 34, "#ffffff", "#a3a7b0", "#22242a", false);
    drawSphere3D(ctx, 905, 355, 34, "#f4fffc", "#6aafa0", "#1e4b42", false);
  } else if (project.slug === "asc-007") {
    // Industrial high-contrast tensor ring reactor assembly (reminiscent of Helion)
    drawStudioBackdrop(ctx, w, h, "#101620", "#182230", "#080b10", "#8fb8e6cc", 0.5, 0.5);
    // Outer radial radial arms
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(a);
      drawExtrudedSlab(ctx, 118, -38, 170, 76, 12, "#d8e4f2", "#475970", "rgba(255,255,255,0.55)");
      // Glowing active vs gated slot strip
      ctx.fillStyle = i % 2 === 0 ? "#88c0ff" : "#2b3748";
      ctx.fillRect(140, -14, 120, 28);
      ctx.restore();
    }
    // Concentric machined copper/steel coils in center
    for (let r = 132; r >= 54; r -= 24) {
      ctx.strokeStyle = r === 132 ? "#e4eef9" : r === 108 ? "#e09a6c" : "#8ea8c3";
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawSphere3D(ctx, w * 0.5, h * 0.5, 36, "#ffffff", "#a2ccfa", "#203b5a", false);
  } else if (project.slug === "drop-chain") {
    // Iridescent violet/cobalt interlocked smart-account torus sculpture
    drawStudioBackdrop(ctx, w, h, "#1c1830", "#272144", "#0e0c18", "#a496eacc", 0.5, 0.48);
    // Back vault ring
    ctx.save();
    ctx.lineWidth = 44;
    const g1 = ctx.createLinearGradient(340, 140, 740, 560);
    g1.addColorStop(0, "#f2ebff");
    g1.addColorStop(0.45, "#9c8ce0");
    g1.addColorStop(1, "#392e6e");
    ctx.strokeStyle = g1;
    ctx.beginPath();
    ctx.arc(540, 355, 165, 0, Math.PI * 2);
    ctx.stroke();

    // Front interlocked cyan-silver ring
    const g2 = ctx.createLinearGradient(560, 140, 940, 560);
    g2.addColorStop(0, "#ffffff");
    g2.addColorStop(0.5, "#83d2e8");
    g2.addColorStop(1, "#2f4e7a");
    ctx.strokeStyle = g2;
    ctx.beginPath();
    ctx.arc(740, 365, 165, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Key validation monolith in front overlap
    drawExtrudedSlab(ctx, 590, 290, 100, 140, 20, "#f7f5ff", "#685aa8", "rgba(255,255,255,0.8)");
    drawSphere3D(ctx, 640, 360, 24, "#ffffff", "#c2b6ff", "#3b2e75", false);
  } else if (project.slug === "openmark") {
    // Tactile alabaster & terracotta layered desktop workspace sheets
    drawStudioBackdrop(ctx, w, h, "#2d201c", "#3a2923", "#15100e", "#e5896fcc", 0.52, 0.48);
    // Warm architectural cardstock layers fanned cleanly
    drawExtrudedSlab(ctx, 250, 165, 780, 420, 28, "#f0ede6", "#9f9990", "rgba(255,255,255,0.7)");
    drawExtrudedSlab(ctx, 320, 215, 640, 320, 22, "#242427", "#111113", "rgba(255,255,255,0.16)");
    // Glowing coral bookmark ribbons & floating orbs
    drawExtrudedSlab(ctx, 370, 255, 165, 240, 16, "#ea7656", "#9d391e", "rgba(255,220,210,0.5)");
    drawExtrudedSlab(ctx, 560, 255, 350, 108, 16, "#3a3a40", "#1b1b1f", "rgba(255,255,255,0.22)");
    drawExtrudedSlab(ctx, 560, 386, 350, 108, 16, "#6aafa0", "#2f6a5e", "rgba(220,255,248,0.45)");
  } else {
    // Way4Track: bright topographic desert/sage telemetry terrain diorama
    drawStudioBackdrop(ctx, w, h, "#2c3428", "#475942", "#171c15", "#d8be7dcc", 0.5, 0.46);
    // Sculpted rolling topographic contour hills
    const colors = ["#6e8a64", "#8aa478", "#b2bf8a", "#d9c88c"];
    colors.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      const baseY = 230 + i * 95;
      ctx.moveTo(0, h);
      ctx.lineTo(0, baseY);
      ctx.bezierCurveTo(w * 0.28, baseY - 95, w * 0.62, baseY + 80, w, baseY - 35);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    });
    // Fleet corridor route & luminous amber telemetry beacon
    ctx.strokeStyle = "#fff4d2";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(140, 520);
    ctx.bezierCurveTo(420, 440, 620, 250, 1090, 280);
    ctx.stroke();

    drawSphere3D(ctx, 640, 350, 58, "#fff9e6", "#ebc267", "#7d5b14");
    drawSphere3D(ctx, 350, 445, 28, "#ffffff", "#93d4c4", "#28584d");
    drawSphere3D(ctx, 940, 275, 28, "#ffffff", "#f08665", "#7c2e17");
  }

  addFineTooth(ctx, w, h, 14);
  const url = c.toDataURL("image/png");
  artCache.set(project.slug, url);
  return url;
}

export function createProjectDepthDataUrl(project) {
  if (depthCache.has(project.slug)) return depthCache.get(project.slug);
  const w = 256;
  const h = 144;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  // Smooth volumetric depth dome + foreground accents for crisp parallax
  ctx.fillStyle = "#222222";
  ctx.fillRect(0, 0, w, h);

  const centerDome = ctx.createRadialGradient(w * 0.5, h * 0.48, 8, w * 0.5, h * 0.48, w * 0.45);
  centerDome.addColorStop(0, "#ffffff");
  centerDome.addColorStop(0.5, "#9c9c9c");
  centerDome.addColorStop(1, "#222222");
  ctx.fillStyle = centerDome;
  ctx.fillRect(0, 0, w, h);

  if (project.slug === "mikey" || project.slug === "openmark") {
    const slab = ctx.createLinearGradient(0, h * 0.2, 0, h * 0.8);
    slab.addColorStop(0, "#e5e5e5");
    slab.addColorStop(1, "#666666");
    ctx.fillStyle = slab;
    ctx.fillRect(w * 0.18, h * 0.25, w * 0.64, h * 0.48);
  }

  const url = c.toDataURL("image/png");
  depthCache.set(project.slug, url);
  return url;
}

export function createPlateLogoDataUrl(project) {
  if (plateCache.has(project.slug)) return plateCache.get(project.slug);
  const s = 512;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d");

  const accent = project.palette?.accent || "#6aafa0";
  const secondary = project.palette?.secondary || "#f7f7f7";

  // Subtle dark brushed backdrop inside face bounds so emblem edges read crisply
  const bg = ctx.createRadialGradient(s * 0.42, s * 0.36, 20, s * 0.5, s * 0.5, s * 0.6);
  bg.addColorStop(0, "#292a2e");
  bg.addColorStop(1, "#121316");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  // Subtle iridescent corner glint
  const glint = ctx.createLinearGradient(0, 0, s, s);
  glint.addColorStop(0, `${accent}33`);
  glint.addColorStop(0.5, "transparent");
  glint.addColorStop(1, "rgba(180,170,213,0.22)");
  ctx.fillStyle = glint;
  ctx.fillRect(0, 0, s, s);

  const cx = s * 0.5;
  const cy = s * 0.5;
  ctx.save();

  if (project.slug === "flow") {
    // Glowing volumetric double-ring emblem with holographic sheen
    const grad = ctx.createLinearGradient(cx - 120, cy - 80, cx + 120, cy + 80);
    grad.addColorStop(0, "#d7fff6");
    grad.addColorStop(0.5, "#6aafa0");
    grad.addColorStop(1, "#378596");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(cx - 46, cy, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 46, cy, 74, 0, Math.PI * 2);
    ctx.stroke();
    drawSphere3D(ctx, cx, cy, 24, "#ffffff", "#9ce8d6", "#25574c", false);
  } else if (project.slug === "mikey") {
    // 3D beveled iridescent command cap
    const grad = ctx.createLinearGradient(cx - 110, cy - 80, cx + 110, cy + 80);
    grad.addColorStop(0, "#ffd8ca");
    grad.addColorStop(0.5, "#e06a4a");
    grad.addColorStop(1, "#9a3519");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(cx - 120, cy - 84, 240, 168, 42);
    ctx.fill();
    ctx.fillStyle = "#141416";
    ctx.beginPath();
    ctx.roundRect(cx - 94, cy - 58, 188, 116, 26);
    ctx.fill();
    ctx.fillStyle = "#f7f5f2";
    ctx.font = "700 72px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MK", cx, cy + 4);
  } else if (project.slug === "asc-007") {
    // Spectral chrome prism crest
    const grad = ctx.createLinearGradient(cx - 100, cy - 100, cx + 100, cy + 100);
    grad.addColorStop(0, "#eef6ff");
    grad.addColorStop(0.45, "#8ea8c3");
    grad.addColorStop(1, "#455c7a");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(cx, cy, 110, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#d9ebff";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 76);
    ctx.lineTo(cx + 68, cy + 56);
    ctx.lineTo(cx - 68, cy + 56);
    ctx.closePath();
    ctx.fill();
  } else if (project.slug === "drop-chain") {
    // Sculpted chrome chain links
    const grad = ctx.createLinearGradient(cx - 120, cy - 80, cx + 120, cy + 80);
    grad.addColorStop(0, "#f2eeff");
    grad.addColorStop(0.5, "#b4aad5");
    grad.addColorStop(1, "#6b88d6");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.roundRect(cx - 126, cy - 58, 150, 116, 58);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(cx - 24, cy - 58, 150, 116, 58);
    ctx.stroke();
  } else if (project.slug === "openmark") {
    // Chrome segmented grid glyph
    const grad = ctx.createLinearGradient(cx - 100, cy - 100, cx + 100, cy + 100);
    grad.addColorStop(0, "#fff5f0");
    grad.addColorStop(0.5, "#f8955b");
    grad.addColorStop(1, "#d95b38");
    for (let gx = -1; gx <= 1; gx++) {
      for (let gy = -1; gy <= 1; gy++) {
        ctx.fillStyle = (gx + gy) % 2 === 0 ? grad : "#6d7078";
        ctx.beginPath();
        ctx.roundRect(cx + gx * 58 - 20, cy + gy * 58 - 20, 40, 40, 10);
        ctx.fill();
      }
    }
  } else {
    // Way4Track luminous telemetry arch
    const grad = ctx.createLinearGradient(cx - 110, cy, cx + 110, cy);
    grad.addColorStop(0, "#8ad6a7");
    grad.addColorStop(0.5, "#f4d37d");
    grad.addColorStop(1, "#e06a4a");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 24;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 110, cy + 56);
    ctx.quadraticCurveTo(cx - 35, cy - 90, cx, cy + 10);
    ctx.quadraticCurveTo(cx + 40, cy - 100, cx + 110, cy - 25);
    ctx.stroke();
    drawSphere3D(ctx, cx + 110, cy - 25, 22, "#ffffff", secondary, accent, false);
  }
  ctx.restore();

  const url = c.toDataURL("image/png");
  plateCache.set(project.slug, url);
  return url;
}

export function createLabPreviewDataUrl(exp) {
  if (labCache.has(exp.slug)) return labCache.get(exp.slug);
  const w = 800;
  const h = 600;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  const accent = exp.accent || "#6aafa0";
  drawStudioBackdrop(ctx, w, h, "#121416", "#1a1e22", "#0b0c0e", `${accent}90`, 0.52, 0.44);

  ctx.save();
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;

  if (exp.slug === "vector-field") {
    // Glowing Event-Horizon Wormhole Shader + orbital accretion disc
    const cx = w * 0.5;
    const cy = h * 0.48;
    const halo = ctx.createRadialGradient(cx, cy, 40, cx, cy, 290);
    halo.addColorStop(0, "rgba(255, 224, 150, 0.92)");
    halo.addColorStop(0.28, "rgba(182, 130, 210, 0.48)");
    halo.addColorStop(0.6, "rgba(106, 175, 160, 0.22)");
    halo.addColorStop(1, "rgba(12, 13, 15, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 310, 175, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Tilted luminous warp ring
    ctx.strokeStyle = "rgba(255, 232, 175, 0.86)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 260, 74, -0.08, 0, Math.PI * 2);
    ctx.stroke();

    // Inner gravitational core + rainbow diffraction rim
    const core = ctx.createRadialGradient(cx, cy, 26, cx, cy, 108);
    core.addColorStop(0, "#030304");
    core.addColorStop(0.72, "#070709");
    core.addColorStop(0.86, "#e8d7f5");
    core.addColorStop(0.95, "#ffd591");
    core.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.fill();
  } else if (exp.slug === "paper-posters") {
    // Three curved skewed Swiss paper posters ("06", "07", crimson stock)
    const cards = [
      { x: 115, y: 210, w: 185, h: 255, rot: -0.22, bg: "#d9342b", num: "", fg: "#ffffff" },
      { x: 315, y: 150, w: 205, h: 280, rot: -0.14, bg: "#141517", num: "06", fg: "#2ef266" },
      { x: 545, y: 105, w: 175, h: 240, rot: -0.09, bg: "#c92b24", num: "07", fg: "#ffffff" },
    ];
    cards.forEach((p, idx) => {
      ctx.save();
      ctx.translate(p.x + p.w * 0.5, p.y + p.h * 0.5);
      ctx.rotate(p.rot);
      ctx.shadowColor = "rgba(0,0,0,0.6)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 16;
      const g = ctx.createLinearGradient(-p.w / 2, -p.h / 2, p.w / 2, p.h / 2);
      g.addColorStop(0, p.bg);
      g.addColorStop(1, idx === 1 ? "#24262b" : "#991e1a");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(-p.w / 2, -p.h / 2, p.w, p.h, 8);
      ctx.fill();
      ctx.shadowBlur = 0;
      if (p.num) {
        ctx.fillStyle = p.fg;
        ctx.font = "700 112px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.num, 0, 8);
      } else {
        ctx.fillStyle = "rgba(255,255,255,0.72)";
        ctx.font = "500 22px sans-serif";
        ctx.fillText("systems", -45, 72);
      }
      ctx.restore();
    });
  } else if (exp.slug === "threejs-scene") {
    // High-precision monochrome architectural wireframe crane / beacon
    ctx.strokeStyle = "rgba(225, 228, 232, 0.36)";
    ctx.lineWidth = 1.25;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * 36, 480);
      ctx.lineTo(w * 0.5 + i * 95, 575);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(240, 242, 245, 0.72)";
    ctx.lineWidth = 1.4;
    for (let y = 110; y <= 490; y += 26) {
      ctx.strokeRect(368, y, 42, 26);
      ctx.beginPath();
      ctx.moveTo(368, y);
      ctx.lineTo(410, y + 26);
      ctx.moveTo(410, y);
      ctx.lineTo(368, y + 26);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(368, 128);
    ctx.lineTo(548, 118);
    ctx.lineTo(410, 210);
    ctx.moveTo(368, 128);
    ctx.lineTo(255, 195);
    ctx.moveTo(368, 225);
    ctx.lineTo(255, 195);
    ctx.stroke();
    ctx.strokeRect(508, 134, 48, 72);
    const bulb = ctx.createRadialGradient(532, 170, 4, 532, 170, 54);
    bulb.addColorStop(0, "rgba(255,255,255,0.6)");
    bulb.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = bulb;
    ctx.beginPath();
    ctx.arc(532, 170, 54, 0, Math.PI * 2);
    ctx.fill();
  } else if (exp.slug === "dynamic-scrollbar") {
    // Dashed wireframe browser slab + floating pill telemetry rail on right edge
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.roundRect(145, 70, 460, 460, 28);
    ctx.stroke();
    ctx.setLineDash([]);
    const px = 574;
    const py = 128;
    ctx.fillStyle = "#08090a";
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px, py, 64, 210, 32);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(px + 32, py + 42, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(224,106,74,0.85)";
    ctx.font = "700 13px monospace";
    ctx.textAlign = "center";
    ctx.fillText("64%", px + 32, py + 47);
    for (let d = 0; d < 6; d++) {
      ctx.fillStyle = d === 0 ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.18)";
      ctx.beginPath();
      ctx.arc(px + 32, py + 82 + d * 20, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (exp.slug === "pocket-pal") {
    // Isometric handheld dark inference monitor deck + crisp white face buttons
    ctx.save();
    ctx.translate(w * 0.48, h * 0.5);
    ctx.rotate(-0.08);
    ctx.shadowColor = "rgba(0,0,0,0.65)";
    ctx.shadowBlur = 32;
    ctx.fillStyle = "#202327";
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-130, -195, 270, 380, 24);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#dbd8ce";
    ctx.beginPath();
    ctx.roundRect(-105, -168, 220, 175, 10);
    ctx.fill();
    ctx.fillStyle = "#3a403a";
    ctx.font = "600 16px monospace";
    ctx.fillText("INFER:: 4.2ms", -84, -125);
    ctx.fillText("KV:: READY", -84, -96);
    const btns = [
      [0, 62],
      [-52, 108],
      [52, 108],
      [0, 154],
      [-92, 160],
      [92, 160],
    ];
    btns.forEach(([bx, by], i) => {
      ctx.fillStyle = "#f2f2f0";
      ctx.beginPath();
      ctx.arc(bx - 12, by, i >= 4 ? 14 : 21, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  } else if (exp.slug === "live-cursors") {
    // Dashed cubic-bezier peer trajectories + pastel pill handles + cursors
    const peers = [
      { label: "soft otter", bg: "#5b6ee1", x: 180, y: 215, tx: 375, ty: 195 },
      { label: "quiet lynx", bg: "#d99b38", x: 475, y: 145, tx: 650, ty: 265 },
      { label: "space hare", bg: "#9e98e6", x: 420, y: 405, tx: 235, ty: 380 },
    ];
    peers.forEach((p, idx) => {
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(p.x - 140, p.y + (idx === 1 ? -90 : 80));
      ctx.bezierCurveTo(p.x - 40, p.y - 45, p.tx - 60, p.ty + 40, p.x, p.y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = p.bg;
      ctx.beginPath();
      ctx.moveTo(p.x - 16, p.y - 26);
      ctx.lineTo(p.x - 16, p.y - 4);
      ctx.lineTo(p.x - 3, p.y - 12);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.roundRect(p.x, p.y - 18, 175, 44, 22);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "600 22px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(p.label, p.x + 88, p.y + 5);
    });
  } else if (exp.slug === "rotating-gallery") {
    // Circular 3D photo plate ring
    const cx = w * 0.5;
    const cy = h * 0.48;
    const tones = ["#b33939", "#3c6382", "#78e08f", "#e58e26", "#f8efba", "#d1ccc0", "#6a89cc", "#b71540", "#38ada9", "#f6b93b"];
    tones.forEach((tone, i) => {
      const ang = (i / tones.length) * Math.PI * 2;
      const rx = cx + Math.cos(ang) * 145;
      const ry = cy + Math.sin(ang) * 145;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(ang + Math.PI * 0.5);
      ctx.fillStyle = tone;
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-36, -44, 72, 88, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  } else if (exp.slug === "tactile-dial") {
    const cx = w * 0.5;
    const cy = h * 0.48;
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      const hot = i >= 35 || i <= 2;
      ctx.globalAlpha = hot ? 0.96 : 0.28;
      ctx.strokeStyle = hot ? accent : "#ffffff";
      ctx.lineWidth = hot ? 4.5 : 1.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 126, cy + Math.sin(a) * 126);
      ctx.lineTo(cx + Math.cos(a) * (hot ? 182 : 154), cy + Math.sin(a) * (hot ? 182 : 154));
      ctx.stroke();
    }
    drawSphere3D(ctx, cx, cy, 46, "#ffffff", accent, "#1d100c");
  } else if (exp.slug === "neural-gate") {
    const layers = [4, 7, 7, 3];
    const pts = layers.map((n, li) =>
      Array.from({ length: n }, (_, ni) => ({
        x: 150 + li * 168,
        y: (h / (n + 1)) * (ni + 1) - 18,
        active: (li + ni * 2) % 3 !== 0,
      }))
    );
    for (let l = 0; l < pts.length - 1; l++) {
      pts[l].forEach((a) =>
        pts[l + 1].forEach((b) => {
          ctx.globalAlpha = a.active && b.active ? 0.55 : 0.08;
          ctx.lineWidth = a.active && b.active ? 2.2 : 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        })
      );
    }
    pts.flat().forEach((p) => {
      ctx.globalAlpha = p.active ? 0.95 : 0.25;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.active ? 9 : 5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (exp.slug === "agent-graph") {
    const labels = ["PLAN", "RAG", "TOOL", "MCP", "VERIFY"];
    const nodes = labels.map((lbl, i) => {
      const a = (i / labels.length) * Math.PI * 2 - Math.PI * 0.5;
      return { lbl, x: w * 0.5 + Math.cos(a) * 190, y: h * 0.46 + Math.sin(a) * 145 };
    });
    nodes.forEach((p, i) =>
      nodes.forEach((q, j) => {
        if (j <= i) return;
        ctx.globalAlpha = j === (i + 1) % nodes.length ? 0.8 : 0.16;
        ctx.lineWidth = j === (i + 1) % nodes.length ? 3 : 1.2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();
      })
    );
    nodes.forEach((n, idx) => {
      ctx.globalAlpha = 1;
      ctx.fillStyle = idx < 2 ? accent : "#1c1f22";
      ctx.beginPath();
      ctx.arc(n.x, n.y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = idx < 2 ? "#0e0f10" : "#eaeaea";
      ctx.font = "600 13px monospace";
      ctx.textAlign = "center";
      ctx.fillText(n.lbl, n.x, n.y + 4);
    });
  } else {
    const glyphs = [..."KINETIC::VARMA"];
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    glyphs.forEach((ch, idx) => {
      const gx = 92 + idx * 47;
      const offset = Math.sin(idx * 0.55) * 46;
      ctx.globalAlpha = idx >= 4 && idx <= 8 ? 0.96 : 0.42;
      ctx.fillStyle = idx === 7 ? "#f7f7f7" : accent;
      ctx.font = `600 ${idx === 7 ? 74 : 52}px sans-serif`;
      ctx.fillText(ch, gx, h * 0.48 + offset);
    });
  }
  ctx.restore();

  addFineTooth(ctx, w, h, 10);
  const url = c.toDataURL("image/png");
  labCache.set(exp.slug, url);
  return url;
}
