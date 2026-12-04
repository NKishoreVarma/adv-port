export const WRITING_POSTS = [
  {
    slug: "evidence-backed-rag-pgvector",
    num: 1,
    title: "Draft · Designing Evidence-Backed RAG with pgvector & HNSW",
    shortTitle: "Evidence-Backed RAG (Draft)",
    date: "NOV 2026",
    longDate: "Nov, 2026 · Engineering Draft",
    year: "2026",
    cat: "ai-systems",
    status: "Working Draft",
    summary:
      "Architecture notes from building FLOW: combining PostgreSQL tenant isolation, HNSW vector search, BullMQ ingestion queues, and citation-first synthesis.",
    tldr:
      "This working draft documents the retrieval design behind FLOW. Instead of treating vector similarity as truth, queries filter by tenant boundary first, retrieve ranked chunks via pgvector HNSW, and bind model outputs to verifiable source spans.",
    sections: [
      {
        id: "why-evidence-first",
        heading: "Why evidence-backed retrieval matters",
        paragraphs: [
          "In operational software, a plausible-sounding answer without provenance is worse than an explicit 'not found'. Teams making decisions off internal tools need to trace an answer back to the exact record, timestamp, and source system.",
          "While designing FLOW, separating retrieval scoring from synthesis allowed us to inspect recall quality independently of LLM prompt behavior.",
        ],
      },
      {
        id: "postgres-and-pgvector",
        heading: "Keeping vectors alongside relational state",
        paragraphs: [
          "Running pgvector inside PostgreSQL with Prisma keeps embeddings transactional with tenant permissions and metadata updates. When a connector syncs or revokes access via BullMQ workers, stale chunks are updated in the same database boundary.",
        ],
        code: {
          lang: "sql",
          snippet: `-- Hybrid tenant-scoped HNSW similarity query (conceptual pattern)
SELECT id, source_id, content,
       1 - (embedding <=> $1::vector) AS score
FROM operational_chunks
WHERE tenant_id = $2
  AND status = 'active'
ORDER BY embedding <=> $1::vector
LIMIT 12;`,
        },
      },
      {
        id: "controlled-execution",
        heading: "Governance for multi-agent tool calls",
        paragraphs: [
          "Read queries and write actions should never share the same trust tier. Tool orchestration in FLOW distinguishes retrieval tools from mutating workflows, enforcing explicit schema validation and tenant guards before execution.",
        ],
      },
    ],
    credits: [
      { label: "FLOW Project Breakdown", href: "/projects/flow", internal: true },
      { label: "pgvector Documentation", href: "https://github.com/pgvector/pgvector" },
    ],
  },
  {
    slug: "cpu-sparse-inference-notes",
    num: 2,
    title: "Note · Activation Gating in CPU Sparse Inference (ASC-007)",
    shortTitle: "CPU Sparse Inference Notes",
    date: "OCT 2026",
    longDate: "Oct, 2026 · Research Note",
    year: "2026",
    cat: "research",
    status: "Research Note",
    summary:
      "Honest observations from benchmarking selective computation and activation gating in Python, NumPy, and PyTorch on commodity CPUs.",
    tldr:
      "Reducing theoretical FLOPs via activation gating does not automatically speed up CPU inference. Memory gather/scatter costs and SIMD cache locality dominate unless sparsity stays structured and high.",
    sections: [
      {
        id: "hypothesis",
        heading: "The initial hypothesis",
        paragraphs: [
          "Dense linear layers multiply every input feature even when intermediate activations are near zero. ASC-007 started by testing whether lightweight gating masks could skip unnecessary multiply-accumulate work on ordinary CPUs.",
        ],
      },
      {
        id: "what-benchmarks-showed",
        heading: "What CPU benchmarks actually showed",
        paragraphs: [
          "Dense BLAS kernels in PyTorch and NumPy are heavily vectorized and cache-aligned. Naively indexing sparse subsets in Python introduces allocation and non-contiguous memory overhead that can run slower than dense GEMM at moderate sparsity.",
          "The takeaway is not a universal speedup—it is a clear map of where block-level sparsity and careful memory layout are required before selective computation pays off.",
        ],
      },
    ],
    credits: [
      { label: "ASC-007 Repository", href: "https://github.com/NKishoreVarma/ASC-007" },
      { label: "ASC-007 Project Page", href: "/projects/asc-007", internal: true },
    ],
  },
  {
    slug: "bridging-gsap-lenis-threejs",
    num: 3,
    title: "Draft · Bridging GSAP, Lenis, and Three.js Without Frame Drops",
    shortTitle: "GSAP + Lenis + Three.js",
    date: "SEP 2026",
    longDate: "Sep, 2026 · Motion Draft",
    year: "2026",
    cat: "3d-web",
    status: "Working Draft",
    summary:
      "Keeping a single animation ticker, avoiding layout thrashing during WebGL camera sync, and honoring reduced-motion fallbacks.",
    tldr:
      "Driving Lenis, GSAP timelines, and Three.js rendering from one coordinated ticker prevents competing requestAnimationFrame loops and keeps pointer-drag physics locked to frame delta.",
    sections: [
      {
        id: "single-ticker",
        heading: "One ticker, zero competing loops",
        paragraphs: [
          "When Three.js, Lenis, and CSS observers each run independent animation loops, frames drift and battery drains even while idle. Sleeping the WebGL renderer after motion settles—and waking only on pointer, wheel, or resize delta—keeps the site quiet at rest.",
        ],
      },
      {
        id: "reduced-motion",
        heading: "Respecting reduced motion as a first-class mode",
        paragraphs: [
          "Every 3D wheel or spatial canvas should pair with an editorial list fallback that remains immediately readable and keyboard-navigable when prefers-reduced-motion is active.",
        ],
      },
    ],
    credits: [
      { label: "Lab Experiments", href: "/lab", internal: true },
      { label: "Portfolio Repository", href: "https://github.com/NKishoreVarma/adv-port" },
    ],
  },
  {
    slug: "erc4337-agent-wallet-validation",
    num: 4,
    title: "Note · Modular Validation for Agent Wallets (ERC-4337 / 7579)",
    shortTitle: "Agent Wallet Validation",
    date: "AUG 2026",
    longDate: "Aug, 2026 · Architecture Note",
    year: "2026",
    cat: "backend",
    status: "Architecture Note",
    summary:
      "Notes from DROP Chain on constraining autonomous agent permissions at the smart-account validation layer.",
    tldr:
      "Giving an AI agent a raw EOA private key couples reasoning bugs directly to irreversible asset loss. ERC-4337 + ERC-7579 validator modules move policy enforcement into deterministic Solidity checks.",
    sections: [
      {
        id: "bounded-authority",
        heading: "Bounded authority over raw keys",
        paragraphs: [
          "DROP Chain explores separating agent transaction construction from on-chain permission verification. Validator modules check target contracts, calldata selectors, and limits before a UserOperation can execute.",
        ],
      },
    ],
    credits: [
      { label: "DROP Chain Repository", href: "https://github.com/NKishoreVarma/Drop-Chain" },
      { label: "DROP Chain Project Page", href: "/projects/drop-chain", internal: true },
    ],
  },
];

export const WRITING_CATEGORIES = ["all", "ai-systems", "backend", "research", "3d-web"];

export const getPostBySlug = (slug) =>
  WRITING_POSTS.find((p) => p.slug === slug) || null;
