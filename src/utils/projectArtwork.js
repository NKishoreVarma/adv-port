// Generates bespoke editorial/technical Canvas artwork (1280x720), depth maps,
// and die-cut plate emblems (512x512) for Three.js textures and detail views.
// No stock photos and no fabricated product screenshots.

const artworkCache = new Map();
const depthCache = new Map();
const plateCache = new Map();
const labPreviewCache = new Map();

function drawGrain(ctx, w, h, alpha = 0.045) {
  const step = 3;
  ctx.save();
  for (let y = 0; y < h; y += step * 2) {
    for (let x = 0; x < w; x += step * 2) {
      const n = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 + 1) % 1;
      ctx.fillStyle = n > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
      ctx.fillRect(x, y, step, step);
    }
  }
  ctx.restore();
}

function drawGrid(ctx, w, h, spacing = 48, color = "rgba(247,247,247,0.06)") {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (let x = spacing; x < w; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = spacing; y < h; y += spacing) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

export function createProjectArtworkDataUrl(project) {
  if (artworkCache.has(project.slug)) return artworkCache.get(project.slug);
  const w = 1280;
  const h = 720;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const { bg, accent, secondary } = project.palette;
  const grad = ctx.createRadialGradient(w * 0.62, h * 0.38, 40, w * 0.5, h * 0.5, w * 0.78);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, "#0d0d0e");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  drawGrid(ctx, w, h, 64, "rgba(255,255,255,0.045)");

  // Subtle ambient glow band
  const glow = ctx.createRadialGradient(w * 0.52, h * 0.48, 20, w * 0.52, h * 0.48, 420);
  glow.addColorStop(0, `${accent}44`);
  glow.addColorStop(0.55, `${accent}14`);
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  if (project.slug === "flow") {
    // HNSW multi-layer retrieval graph & vector node constellation
    const nodes = [
      [340, 210, 12],
      [510, 165, 16],
      [730, 195, 14],
      [920, 240, 11],
      [430, 355, 18],
      [640, 340, 28],
      [840, 370, 17],
      [370, 505, 12],
      [560, 515, 15],
      [760, 495, 14],
      [940, 465, 10],
    ];
    ctx.strokeStyle = `${accent}70`;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const d = Math.hypot(nodes[i][0] - nodes[j][0], nodes[i][1] - nodes[j][1]);
        if (d < 275) {
          ctx.beginPath();
          ctx.moveTo(nodes[i][0], nodes[i][1]);
          ctx.lineTo(nodes[j][0], nodes[j][1]);
          ctx.stroke();
        }
      }
    }
    // Concentric HNSW search rings around central hub
    [110, 190, 270].forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(640, 340, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(106, 175, 160, ${0.28 - idx * 0.07})`;
      ctx.setLineDash([6, 8]);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    nodes.forEach(([nx, ny, nr], idx) => {
      ctx.beginPath();
      ctx.arc(nx, ny, nr, 0, Math.PI * 2);
      ctx.fillStyle = idx === 5 ? accent : "#182421";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = idx === 5 ? secondary : accent;
      ctx.stroke();
    });
  } else if (project.slug === "mikey") {
    // Menu-bar command pill & multi-provider routing arcs
    ctx.strokeStyle = `${accent}99`;
    ctx.lineWidth = 2.2;
    ctx.strokeRect(290, 180, 700, 110);
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.fillRect(290, 180, 700, 110);
    // Routing branches to Gemini / Groq / Ollama
    const targets = [
      [350, 500, "GEMINI"],
      [640, 500, "GROQ"],
      [930, 500, "OLLAMA"],
    ];
    targets.forEach(([tx, ty, label]) => {
      ctx.beginPath();
      ctx.moveTo(640, 290);
      ctx.bezierCurveTo(640, 390, tx, 385, tx, ty - 42);
      ctx.strokeStyle = `${accent}88`;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fillRect(tx - 105, ty - 42, 210, 84);
      ctx.strokeStyle = "rgba(247,247,247,0.28)";
      ctx.strokeRect(tx - 105, ty - 42, 210, 84);

      ctx.fillStyle = secondary;
      ctx.font = "600 18px monospace";
      ctx.textAlign = "center";
      ctx.fillText(label, tx, ty + 6);
    });
    ctx.fillStyle = secondary;
    ctx.font = "500 22px monospace";
    ctx.textAlign = "left";
    ctx.fillText(">_ route --local --cloud", 330, 243);
  } else if (project.slug === "asc-007") {
    // Sparse activation gating matrix (selective vs masked cells)
    const cols = 16;
    const rows = 8;
    const cw = 46;
    const ch = 42;
    const ox = (w - cols * cw) / 2;
    const oy = (h - rows * ch) / 2 - 10;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const hash = ((Math.sin(r * 31.7 + c * 17.3) * 43758.5) % 1 + 1) % 1;
        const active = hash > 0.62;
        ctx.fillStyle = active ? accent : "rgba(255,255,255,0.04)";
        ctx.fillRect(ox + c * cw + 4, oy + r * ch + 4, cw - 8, ch - 8);
        if (active) {
          ctx.strokeStyle = secondary;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(ox + c * cw + 4, oy + r * ch + 4, cw - 8, ch - 8);
        }
      }
    }
  } else if (project.slug === "drop-chain") {
    // Concentric ERC-4337 / 7579 validation rings & modular lock geometry
    const cx = w / 2;
    const cy = h / 2 - 12;
    [220, 165, 110, 56].forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, idx * 0.4, idx * 0.4 + Math.PI * 1.65);
      ctx.strokeStyle = idx % 2 === 0 ? accent : secondary;
      ctx.lineWidth = idx === 0 ? 1.5 : 2.6;
      ctx.stroke();
    });
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 118, cy + Math.sin(ang) * 118);
      ctx.lineTo(cx + Math.cos(ang) * 212, cy + Math.sin(ang) * 212);
      ctx.strokeStyle = "rgba(212,155,84,0.35)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  } else if (project.slug === "openmark") {
    // Editorial layered typographic planes & open-source branch diagram
    for (let i = 0; i < 4; i++) {
      const rx = 310 + i * 38;
      const ry = 145 + i * 26;
      ctx.fillStyle = i === 3 ? "rgba(168,181,162,0.16)" : "rgba(255,255,255,0.03)";
      ctx.strokeStyle = i === 3 ? accent : "rgba(247,247,247,0.18)";
      ctx.lineWidth = 1.6;
      ctx.fillRect(rx, ry, 540, 340);
      ctx.strokeRect(rx, ry, 540, 340);
    }
    ctx.fillStyle = secondary;
    ctx.font = "500 54px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("OPENMARK", 460, 395);
    ctx.fillStyle = accent;
    ctx.font = "500 18px monospace";
    ctx.fillText("FORK · REBRAND · DESKTOP APP", 464, 435);
  } else {
    // Way4Track telemetry arcs & fleet diagnostic sweep
    const cx = w * 0.5;
    const cy = h * 0.52;
    ctx.strokeStyle = "rgba(106,168,184,0.22)";
    ctx.lineWidth = 1.5;
    for (let r = 80; r <= 320; r += 60) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.45, r * 0.72, -0.18, 0, Math.PI * 2);
      ctx.stroke();
    }
    const pts = [
      [350, 410],
      [500, 305],
      [650, 355],
      [815, 250],
      [940, 320],
    ];
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    pts.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fillStyle = secondary;
      ctx.fill();
    });
  }
  ctx.restore();

  // Editorial corner registration metadata
  ctx.fillStyle = "rgba(247,247,247,0.55)";
  ctx.font = "500 18px monospace";
  ctx.textAlign = "left";
  ctx.fillText(`${project.mono} :: ${project.year}`, 48, 56);
  ctx.textAlign = "right";
  ctx.fillText(project.collab.toUpperCase(), w - 48, 56);

  ctx.fillStyle = secondary;
  ctx.font = "600 44px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(project.name, 48, h - 56);
  ctx.fillStyle = "rgba(247,247,247,0.62)";
  ctx.font = "400 18px monospace";
  ctx.textAlign = "right";
  ctx.fillText(project.category.toUpperCase(), w - 48, h - 58);

  drawGrain(ctx, w, h, 0.032);

  const url = canvas.toDataURL("image/png");
  artworkCache.set(project.slug, url);
  return url;
}

export function createProjectDepthDataUrl(project) {
  if (depthCache.has(project.slug)) return depthCache.get(project.slug);
  const w = 256;
  const h = 144;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const g = ctx.createRadialGradient(w * 0.5, h * 0.48, 12, w * 0.5, h * 0.5, w * 0.65);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.55, "#8a8a8a");
  g.addColorStop(1, "#1e1e1e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const url = canvas.toDataURL("image/png");
  depthCache.set(project.slug, url);
  return url;
}

export function createPlateLogoDataUrl(project) {
  if (plateCache.has(project.slug)) return plateCache.get(project.slug);
  const s = 512;
  const canvas = document.createElement("canvas");
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, s, s);
  const cx = s / 2;
  const cy = s / 2;

  // Crisp metallic white emblem so the die shader tints/reliefs it naturally
  ctx.strokeStyle = "#f4f4f2";
  ctx.fillStyle = "#f4f4f2";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (project.slug === "flow") {
    // Interlocking node rings
    ctx.beginPath();
    ctx.arc(cx - 46, cy, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 46, cy, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (project.slug === "mikey") {
    // Rounded command capsule + cursor caret
    ctx.beginPath();
    ctx.roundRect(cx - 120, cy - 68, 240, 136, 44);
    ctx.stroke();
    ctx.font = "700 82px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MK", cx, cy + 4);
  } else if (project.slug === "asc-007") {
    // Sparse 3x3 gate matrix
    const cells = [
      [1, 0, 1],
      [0, 1, 0],
      [1, 1, 0],
    ];
    cells.forEach((row, r) =>
      row.forEach((on, c) => {
        const x = cx - 96 + c * 74;
        const y = cy - 96 + r * 74;
        if (on) ctx.fillRect(x, y, 44, 44);
        else {
          ctx.lineWidth = 8;
          ctx.strokeRect(x + 4, y + 4, 36, 36);
        }
      })
    );
  } else if (project.slug === "drop-chain") {
    // Nested modular diamond
    [118, 66].forEach((r) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r, cy);
      ctx.closePath();
      ctx.stroke();
    });
  } else if (project.slug === "openmark") {
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0.4, Math.PI * 2 - 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Way4Track compass/route chevrons
    ctx.beginPath();
    ctx.moveTo(cx - 110, cy + 60);
    ctx.lineTo(cx - 28, cy - 60);
    ctx.lineTo(cx + 30, cy + 25);
    ctx.lineTo(cx + 112, cy - 72);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 112, cy - 72, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  const url = canvas.toDataURL("image/png");
  plateCache.set(project.slug, url);
  return url;
}

export function createLabPreviewDataUrl(exp) {
  if (labPreviewCache.has(exp.slug)) return labPreviewCache.get(exp.slug);
  const w = 800;
  const h = 600;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#171718";
  ctx.fillRect(0, 0, w, h);
  drawGrid(ctx, w, h, 40, "rgba(255,255,255,0.04)");

  const glow = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, 280);
  glow.addColorStop(0, `${exp.accent}55`);
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = exp.accent;
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 48 + i * 34, i * 0.5, i * 0.5 + Math.PI * 1.4);
    ctx.stroke();
  }

  ctx.fillStyle = "#f7f7f7";
  ctx.font = "500 32px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(exp.name, 36, h - 42);
  ctx.fillStyle = "rgba(247,247,247,0.6)";
  ctx.font = "500 15px monospace";
  ctx.textAlign = "right";
  ctx.fillText(`${exp.tag.toUpperCase()} · ${exp.badge.toUpperCase()}`, w - 36, h - 44);

  drawGrain(ctx, w, h, 0.03);
  const url = canvas.toDataURL("image/png");
  labPreviewCache.set(exp.slug, url);
  return url;
}
