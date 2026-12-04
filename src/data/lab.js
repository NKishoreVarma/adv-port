export const LAB_EXPERIMENTS = [
  {
    slug: "vector-field",
    name: "Vector Field",
    tag: "3D",
    badge: "New",
    year: "2026",
    summary: "Orbital HNSW semantic gravity field where query pulses pull nearest embeddings into orbit.",
    description:
      "A real-time canvas & spatial shader study inspired by FLOW's pgvector HNSW retrieval graph. Emit query impulses and inspect multi-vector gravitational attraction.",
    controls: ["Click to emit query", "Move pointer to steer", "Adjust K-neighbors"],
    accent: "#6aafa0",
  },
  {
    slug: "paper-posters",
    name: "Paper Posters",
    tag: "3D",
    badge: "New",
    year: "2026",
    summary: "Curved cardstock & crimson/acid-green numbered posters pinned across subtle depth curvature.",
    description:
      "Tactile print-stock geometry study combining paper grain noise, curved vertex bending, and high-contrast Swiss poster numerals.",
    controls: ["Move pointer for tilt", "Toggle grain stock", "Adjust curvature"],
    accent: "#e06a4a",
  },
  {
    slug: "threejs-scene",
    name: "ThreeJs Scene",
    tag: "3D",
    badge: "Wire",
    year: "2026",
    summary: "Minimal monochrome architectural wireframe beacon study tuned for real-time line rasterization.",
    description:
      "Pure Three.js wireframe architectural geometry exploring atmospheric rim silhouette and zero-texture depth clarity on charcoal stock.",
    controls: ["Orbit pointer", "Toggle wireframe density", "Inspect FOV"],
    accent: "#9aa0a6",
  },
  {
    slug: "dynamic-scrollbar",
    name: "Dynamic Scrollbar",
    tag: "UI",
    badge: "Tool",
    year: "2026",
    summary: "Telemetry scroll-progress rail with live elapsed indicator and tactile spring scrub handle.",
    description:
      "Minimal micro-UI widget pairing fixed chrome border geometry with a compact pill scrollbar exposing section velocity and progress.",
    controls: ["Scrub handle", "Toggle velocity readout", "Snap sections"],
    accent: "#b5b575",
  },
  {
    slug: "pocket-pal",
    name: "Pocket Pal",
    tag: "3D",
    badge: "New",
    year: "2026",
    summary: "Hardware-styled handheld local-LLM monitor deck with matte chassis and tactile face buttons.",
    description:
      "Procedural 3D device study modeling a compact edge-inference deck for inspecting token latency, quantization profile, and thermal headroom.",
    controls: ["Drag to inspect", "Press face keys", "Cycle telemetry"],
    accent: "#6aafa0",
  },
  {
    slug: "live-cursors",
    name: "Live Cursors",
    tag: "Interaction",
    badge: "New",
    year: "2026",
    summary: "Multi-peer cursor choreography with color-coded handle pills and dashed trajectory splines.",
    description:
      "Real-time presence sandbox visualizing damped cursor easing, bezier trail history, and non-blocking ephemeral badges.",
    controls: ["Move pointer", "Adjust swarm damping", "Emit ping"],
    accent: "#8e94f2",
  },
  {
    slug: "tactile-dial",
    name: "Dial",
    tag: "Motion",
    badge: "Physics",
    year: "2026",
    summary: "Precision rotary detent dial with critically-damped spring snap and vernier notch marks.",
    description:
      "Isolates the physical rotary spring physics powering the homepage Two-Wheel Press, tuned for crisp detent resistance.",
    controls: ["Drag or scroll to spin", "Arrow keys step", "Click notch to snap"],
    accent: "#e06a4a",
  },
  {
    slug: "rotating-gallery",
    name: "Rotating Gallery",
    tag: "Gallery",
    badge: "3D",
    year: "2026",
    summary: "Continuous orbital ring of tilted visual plates rotating smoothly along depth perspective.",
    description:
      "Closed-loop radial card ring experimenting with foreshortening, card lean synchronization, and hover slow-down inertia.",
    controls: ["Hover ring to brake", "Scroll speed", "Click plate"],
    accent: "#d97757",
  },
  {
    slug: "neural-gate",
    name: "Neural Gate",
    tag: "Research",
    badge: "ASC-007",
    year: "2025",
    summary: "Sparse activation gating visualizer testing theoretical MAC savings vs CPU mask branch cost.",
    description:
      "Empirical matrix visualizer for ASC-007 showing active weight paths as gating thresholds sweep dynamically.",
    controls: ["Threshold slider", "Reseed activations", "Toggle mask overhead"],
    accent: "#8ea8c3",
  },
  {
    slug: "agent-graph",
    name: "Agent Graph",
    tag: "Systems",
    badge: "ReAct",
    year: "2026",
    summary: "Deterministic MCP tool-call router visualizing bounded state hops between workers.",
    description:
      "State-machine topology showing planner, pgvector retriever, sandbox executor, and verification handoffs.",
    controls: ["Trigger trace", "Adjust concurrency", "Step hop"],
    accent: "#598c7c",
  },
  {
    slug: "kinetic-type",
    name: "Kinetic Type",
    tag: "Typography",
    badge: "Letters",
    year: "2026",
    summary: "Character-level proximal displacement & SVG motion-blur odometer column typography.",
    description:
      "Interactive study balancing expressive micro-typography response with strict screen-reader accessibility and reduced-motion fallbacks.",
    controls: ["Sweep pointer across glyphs", "Tune spring radius", "Toggle blur"],
    accent: "#b4aad5",
  },
];

export const getLabBySlug = (slug) =>
  LAB_EXPERIMENTS.find((item) => item.slug === slug) || null;
