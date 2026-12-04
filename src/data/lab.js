export const LAB_EXPERIMENTS = [
  {
    slug: "vector-field",
    name: "Vector Field",
    tag: "AI / 3D",
    badge: "FLOW RAG",
    year: "2026",
    summary: "Interactive HNSW semantic cluster field where query vectors propagate to nearest neighbors.",
    description:
      "A real-time canvas & spatial visualization inspired by FLOW's pgvector HNSW retrieval graph. Click anywhere to emit a query vector and inspect nearest-neighbor cosine links.",
    controls: ["Click to emit query", "Move pointer to steer", "Adjust K-neighbors"],
    accent: "#6aafa0",
  },
  {
    slug: "neural-gate",
    name: "Neural Gate",
    tag: "Research",
    badge: "ASC-007",
    year: "2025",
    summary: "Activation gating & sparse CPU computation visualizer benchmarking mask vs speedup trade-offs.",
    description:
      "Interactive matrix visualizer demonstrating ASC-007's empirical thesis: dynamic activation thresholding sparsifies sub-threshold neurons and measures mask branch cost on CPU.",
    controls: ["Threshold slider", "Reseed activations", "Toggle overhead model"],
    accent: "#8ea8c3",
  },
  {
    slug: "tactile-dial",
    name: "Tactile Dial",
    tag: "Motion",
    badge: "Physics",
    year: "2026",
    summary: "Rotary detent dial with critically-damped spring snap, angular momentum inertia, and notches.",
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
    summary: "Single-ticker lattice of coupled springs reacting to pointer shear velocity and click shockwaves.",
    description:
      "Hundreds of archival ink nodes integrated on one requestAnimationFrame loop. Pointer movement imparts directional shear while clicks emit radial pressure impulses.",
    controls: ["Move pointer across grid", "Click for shockwave", "Tune stiffness"],
    accent: "#b5b575",
  },
  {
    slug: "orbital-shader",
    name: "Orbital Shader",
    tag: "WebGL",
    badge: "Three.js",
    year: "2026",
    summary: "Procedural surface distortion & spectral rim dispersion study tuned for matte ink and rag paper.",
    description:
      "A minimal GPU displacement field exploring spectral rim glint, anisotropic highlight falloff, and theme-aware charcoal/paper tone mapping.",
    controls: ["Move pointer for glint", "Toggle wireframe", "Adjust dispersion"],
    accent: "#b4aad5",
  },
  {
    slug: "agent-graph",
    name: "Agent Graph",
    tag: "Orchestration",
    badge: "ReAct",
    year: "2026",
    summary: "Deterministic tool-call router visualizing parallel subagent handoffs and bounded context depth.",
    description:
      "Inspired by production MCP and multi-agent pipelines: inspect how state hops cleanly between planner, retriever, tool executor, and verifier without unbounded loops.",
    controls: ["Click to trigger trace", "Adjust concurrency", "Step tool hop"],
    accent: "#598c7c",
  },
  {
    slug: "kinetic-type",
    name: "Kinetic Type",
    tag: "Typography",
    badge: "Letters",
    year: "2026",
    summary: "Per-glyph proximal spring displacement and column-roll motion blur for editorial display headlines.",
    description:
      "Character-level spatial responsiveness tested against strict screen-reader semantics, pointer-coarse filtering, and prefers-reduced-motion degradation.",
    controls: ["Sweep pointer across glyphs", "Adjust spring radius", "Toggle column blur"],
    accent: "#db2777",
  },
  {
    slug: "live-cursors",
    name: "Live Cursors",
    tag: "Interaction",
    badge: "Presence",
    year: "2026",
    summary: "Multi-peer cursor choreography with latency damping, orbital flocking, and ephemeral status pings.",
    description:
      "Interactive presence field demonstrating multi-user coordinate smoothing, ambient trajectories, and lightweight ephemera without blocking scroll or layout.",
    controls: ["Move pointer", "Adjust swarm speed", "Pulse beacon"],
    accent: "#f8955b",
  },
];

export const getLabBySlug = (slug) =>
  LAB_EXPERIMENTS.find((item) => item.slug === slug) || null;
