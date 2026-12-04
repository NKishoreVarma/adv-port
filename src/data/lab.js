export const LAB_EXPERIMENTS = [
  {
    slug: "vector-field",
    name: "Vector Field",
    tag: "AI / 3D",
    badge: "Live",
    year: "2026",
    summary: "Interactive HNSW / semantic cluster map where query pulses propagate to nearest neighbors.",
    description:
      "A real-time canvas & spatial visualization inspired by FLOW’s pgvector HNSW retrieval graph. Click anywhere to emit a query vector and inspect nearest-neighbor cosine links.",
    controls: ["Click to emit query", "Drag to orbit", "Adjust K-neighbors"],
    accent: "#6aafa0",
  },
  {
    slug: "neural-gate",
    name: "Neural Gate",
    tag: "Research",
    badge: "ASC-007",
    year: "2025",
    summary: "Activation gating & sparse computation visualizer testing theoretical vs CPU mask overhead.",
    description:
      "Interactive matrix visualizer demonstrating ASC-007’s core question: toggling activation thresholds hides sub-threshold neurons, showing theoretical MAC savings alongside realistic sparse-mask overhead.",
    controls: ["Threshold slider", "Reseed activations", "Toggle overhead model"],
    accent: "#8ea8c3",
  },
  {
    slug: "tactile-dial",
    name: "Tactile Dial",
    tag: "Motion",
    badge: "Physics",
    year: "2026",
    summary: "Rotary detent dial with spring landing, angular velocity inertia, and harmonic notch ticks.",
    description:
      "A physical rotary control implementing the same critically-damped detent spring and momentum reach used in the homepage Two-Wheel Press.",
    controls: ["Drag or scroll to spin", "Arrow keys step stations", "Click station to snap"],
    accent: "#e06a4a",
  },
  {
    slug: "spring-matrix",
    name: "Spring Matrix",
    tag: "Canvas",
    badge: "60 FPS",
    year: "2026",
    summary: "Single-ticker grid of coupled springs reacting to pointer velocity and click shockwaves.",
    description:
      "Hundreds of archival ink dots integrated on a single requestAnimationFrame loop. Pointer movement imparts directional shear while clicks propagate radial impulses.",
    controls: ["Move pointer across grid", "Click for shockwave", "Tune stiffness"],
    accent: "#b5b575",
  },
  {
    slug: "orbital-shader",
    name: "Orbital Shader",
    tag: "WebGL",
    badge: "Three.js",
    year: "2026",
    summary: "Custom Three.js GLSL displacement sphere with iridescent rim dispersion and cursor glint.",
    description:
      "A minimal Three.js shader study exploring spectral rim dispersion, surface noise displacement, and theme-aware ink/paper tone mapping.",
    controls: ["Move pointer for tilt & glint", "Toggle wireframe", "Adjust dispersion"],
    accent: "#b4aad5",
  },
  {
    slug: "live-cursors",
    name: "Live Cursors",
    tag: "Interaction",
    badge: "Echo",
    year: "2026",
    summary: "Simulated peer cursor choreography with color-coded presence tags and ephemeral chat bubbles.",
    description:
      "An interactive sandbox demonstrating the multi-cursor presence layer: watch ambient peer trajectories respond to your pointer and press '/' to broadcast an ephemeral note.",
    controls: ["Move pointer", "Press '/' to type note", "Toggle peer density"],
    accent: "#f8955b",
  },
];

export const getLabBySlug = (slug) =>
  LAB_EXPERIMENTS.find((item) => item.slug === slug) || null;
