export const PROJECTS = [
  {
    slug: "flow",
    name: "FLOW",
    collab: "ai startup",
    year: "2025–2026",
    mono: "FL",
    category: "AI Operational Intelligence Platform",
    role: "Founder & Lead AI / Systems Engineer",
    summary:
      "An AI-powered operational intelligence platform that connects business tools, retrieves organizational knowledge, and helps teams reason over and act on live operational data.",
    overview:
      "FLOW is built to replace fragmented search and ungrounded chat wrappers with an evidence-backed operational intelligence layer. It ingests structured and unstructured signals from connected business tools, indexes vector representations in PostgreSQL with pgvector HNSW, and coordinates multi-agent workflows with explicit tenant isolation and controlled tool execution.",
    highlights: [
      "Hybrid retrieval pipeline combining PostgreSQL relational filters with pgvector HNSW approximate nearest-neighbor search and Prisma ORM schemas.",
      "Asynchronous ingestion, embedding, and workflow orchestration backed by Redis and BullMQ job queues in Node.js.",
      "Evidence-backed answer synthesis that cites retrieved organizational records rather than unverified generation.",
      "Multi-agent tool orchestration with strict tenant isolation boundaries and governance controls before state-changing actions.",
    ],
    architecture: [
      { label: "Ingestion & Queues", value: "Node.js · Redis · BullMQ workers" },
      { label: "Storage & Vector Index", value: "PostgreSQL · pgvector (HNSW) · Prisma" },
      { label: "Agent Layer", value: "Multi-agent tool orchestration · Evidence grounding" },
      { label: "Security & Control", value: "Tenant isolation · Controlled execution governance" },
    ],
    stack: [
      "AI Agents",
      "RAG",
      "pgvector",
      "HNSW",
      "PostgreSQL",
      "Prisma",
      "Redis",
      "BullMQ",
      "Node.js",
      "Multi-Agent Workflows",
      "Tenant Isolation",
    ],
    palette: { bg: "#141c1a", accent: "#6aafa0", secondary: "#d8ece7" },
    links: [],
    note: "Primary AI startup & systems engineering project.",
  },
  {
    slug: "mikey",
    name: "Mikey",
    collab: "macos assistant",
    year: "2025",
    mono: "MK",
    category: "Local macOS AI Desktop Assistant",
    role: "Creator & Developer",
    summary:
      "A personal macOS menu-bar AI assistant designed for fast, keyboard-first invocation with unified routing across cloud APIs and local models.",
    overview:
      "Inspired by compact menu-bar productivity utilities on macOS, Mikey eliminates browser-tab switching when working with LLMs. It routes prompts seamlessly between hosted inference APIs (Gemini, Groq) and private local runtimes (Ollama) behind a focused desktop interface.",
    highlights: [
      "Low-friction macOS desktop / menu-bar UX engineered for quick-capture queries and iterative developer workflows.",
      "Unified provider routing layer supporting Google Gemini, Groq fast inference, and local Ollama models.",
      "Configurable API integrations allowing instant switching between cloud speed and offline local privacy.",
    ],
    architecture: [
      { label: "Platform", value: "macOS desktop menu-bar experience" },
      { label: "Cloud Providers", value: "Gemini · Groq API integrations" },
      { label: "Local Runtime", value: "Ollama · Local LLMs" },
      { label: "Routing", value: "Unified prompt dispatch & model switching" },
    ],
    stack: [
      "macOS Desktop",
      "AI Provider Routing",
      "Gemini",
      "Groq",
      "Ollama",
      "Local LLMs",
      "API Integrations",
    ],
    palette: { bg: "#19191b", accent: "#e06a4a", secondary: "#f4ede8" },
    links: [
      {
        label: "GitHub Repository",
        url: "https://github.com/NKishoreVarma/mikey---a-clicky-assistant",
      },
    ],
    note: "Open-source personal desktop AI utility.",
  },
  {
    slug: "asc-007",
    name: "ASC-007",
    collab: "sparse ml research",
    year: "2025",
    mono: "A7",
    category: "Experimental CPU Sparse Inference",
    role: "Researcher & Author",
    summary:
      "An experimental investigation into whether activation gating and selective computation can reduce redundant operations during neural-network inference on standard CPUs.",
    overview:
      "ASC-007 explores conditional execution and sparse computation paths on commodity CPUs where dense matrix multiplications dominate latency. Rather than assuming theoretical FLOP reductions translate directly to wall-clock speedups, the project benchmarks real NumPy and PyTorch execution overhead honestly against dense baselines.",
    highlights: [
      "Implemented activation gating and selective channel/neuron computation experiments in Python, NumPy, and PyTorch.",
      "Built controlled CPU benchmarking harnesses comparing theoretical operation counts against actual wall-clock latency.",
      "Documented practical trade-offs honestly: sparse indexing and branch/mask overhead on CPUs often negate naive FLOP savings without specialized kernels or high sparsity ratios.",
    ],
    architecture: [
      { label: "Core Stack", value: "Python · NumPy · PyTorch" },
      { label: "Mechanism", value: "Activation gating · Selective computation" },
      { label: "Evaluation", value: "CPU wall-clock benchmarking vs dense baseline" },
      { label: "Status", value: "Experimental research — mixed / regime-dependent results" },
    ],
    stack: [
      "Python",
      "NumPy",
      "PyTorch",
      "Sparse Computation",
      "Activation Gating",
      "CPU Benchmarking",
      "Performance Analysis",
    ],
    palette: { bg: "#16181c", accent: "#8ea8c3", secondary: "#e6edf5" },
    links: [
      {
        label: "GitHub Repository",
        url: "https://github.com/NKishoreVarma/ASC-007",
      },
    ],
    note: "Experimental research repository — honest negative and positive regime findings.",
  },
  {
    slug: "drop-chain",
    name: "DROP Chain",
    collab: "web3 security",
    year: "2025",
    mono: "DC",
    category: "Agent-Wallet Security Architecture",
    role: "Architecture & Smart Contract Developer",
    summary:
      "A Web3 agent-wallet security architecture built around ERC-4337 smart accounts and ERC-7579 modular validation for bounded autonomous execution.",
    overview:
      "As autonomous AI agents begin initiating on-chain transactions, unrestricted private keys create unacceptable blast radius. DROP Chain investigates smart-account guardrails using ERC-4337 account abstraction and ERC-7579 modular validators in Solidity to constrain what an agent session key can execute.",
    highlights: [
      "Modular smart-account validation architecture aligned with ERC-4337 UserOperations and ERC-7579 validator modules.",
      "On-chain policy and spending/target validation rules written in Solidity to gate agent-initiated calls.",
      "Clear separation between agent execution intent and smart-account security enforcement.",
    ],
    architecture: [
      { label: "Account Standard", value: "ERC-4337 Smart Accounts" },
      { label: "Modularity", value: "ERC-7579 Validator Modules" },
      { label: "Contracts", value: "Solidity policy & execution checks" },
      { label: "Focus", value: "Bounded agent-wallet permissions" },
    ],
    stack: [
      "ERC-4337",
      "ERC-7579",
      "Smart Accounts",
      "Solidity",
      "Wallet Validation",
      "Agent Security",
      "Web3 Architecture",
    ],
    palette: { bg: "#1b1715", accent: "#d49b54", secondary: "#f7efe4" },
    links: [
      {
        label: "GitHub Repository",
        url: "https://github.com/NKishoreVarma/Drop-Chain",
      },
    ],
    note: "Modular smart-account security architecture for AI agents.",
  },
  {
    slug: "openmark",
    name: "OpenMark",
    collab: "open source",
    year: "2025",
    mono: "OM",
    category: "Open-Source Desktop Application",
    role: "Software Engineer & Maintainer",
    summary:
      "An open-source desktop application engineering project forked and rebranded from OpenHuman, focused on clean codebase ownership and desktop ergonomics.",
    overview:
      "OpenMark is a fork and structured rebrand of the OpenHuman desktop application. The work centered on understanding an existing desktop architecture, adapting branding, packaging, and configuration cleanly, and maintaining a practical open-source software build.",
    highlights: [
      "Forked, audited, and rebranded the upstream OpenHuman desktop application into OpenMark.",
      "Refactored application metadata, build targets, and UI identity while preserving core desktop capabilities.",
      "Practiced upstream code navigation, clean diff management, and open-source desktop engineering.",
    ],
    architecture: [
      { label: "Lineage", value: "Fork & rebrand of OpenHuman" },
      { label: "Target", value: "Cross-platform desktop application" },
      { label: "Focus", value: "Software engineering & open-source maintenance" },
    ],
    stack: [
      "Desktop Application",
      "Open Source",
      "JavaScript / TypeScript",
      "Architecture Refactoring",
      "Build Packaging",
    ],
    palette: { bg: "#181918", accent: "#a8b5a2", secondary: "#eef2ec" },
    links: [],
    note: "Open-source desktop fork and engineering rebrand.",
  },
  {
    slug: "way4track",
    name: "Way4Track",
    collab: "w/leadxpo · team",
    year: "2024–2026",
    mono: "W4",
    category: "Professional Team Experience · Fleet Monitoring",
    role: "Full-Stack Developer (Nov 2024–May 2025) → AI Engineer (Jun 2025–Feb 2026)",
    summary:
      "Worked as part of the engineering team at LeadXpo on Way4Track, a multi-module vehicle and fleet monitoring platform spanning telemetry, compliance, and diagnostics.",
    overview:
      "At LeadXpo, I collaborated within the product engineering team on Way4Track across two consecutive roles: first as a Full-Stack Developer (November 2024 – May 2025) and subsequently as an AI Engineer (June 2025 – February 2026). The platform supports commercial fleet operations across tracking, regulatory compliance, diagnostics, and video telemetry.",
    highlights: [
      "Collaborated as part of the engineering team building features across live vehicle tracking and fleet operational views.",
      "Contributed within team workflows covering AIS-140 compliance-related functionality, vehicle health diagnostics, fuel monitoring, and tire monitoring.",
      "Supported integration touchpoints across dashcam-related systems and AI-assisted operational workflows during the AI Engineer tenure.",
    ],
    architecture: [
      { label: "Organization", value: "LeadXpo (Team Engineering)" },
      { label: "Tenure", value: "Nov 2024 – Feb 2026 (Full-Stack → AI Engineer)" },
      { label: "Telemetry Domains", value: "Tracking · Fuel · Tire · Vehicle Health · Dashcam" },
      { label: "Compliance", value: "AIS-140 compliance-related functionality" },
    ],
    stack: [
      "Full-Stack Engineering",
      "AI Engineering",
      "Fleet Telemetry",
      "AIS-140 Workflows",
      "Fuel & Tire Monitoring",
      "Dashcam Systems",
      "Team Collaboration",
    ],
    palette: { bg: "#151a1d", accent: "#6aa8b8", secondary: "#e6f2f5" },
    links: [],
    note: "Professional team contribution at LeadXpo — not an independent solo build.",
  },
];

export const getProjectBySlug = (slug) =>
  PROJECTS.find((p) => p.slug === slug) || null;
