import type { VerifiedKnowledgeEntry } from '../knowledge-vault';

export const FRONTIER_AI_KNOWLEDGE: VerifiedKnowledgeEntry[] = [
  {
    title: 'Mixture-of-Experts (MoE) & Sparse Routing Architecture',
    category: 'artificial-intelligence',
    tags: ['moe', 'mixture of experts', 'sparse routing', 'transformer', 'llm', 'top-k gating', 'capacity factor'],
    source: 'AURELI Frontier AI Architecture Repository',
    retrievedAt: '2026-11-20',
    summary:
      'Mixture-of-Experts (MoE) scales model parameter capacity without proportional inference FLOPs by routing each token through a lightweight gating network to only the top-K specialized FFN experts.',
    verifiedFacts: [
      'Sparse activation activates only 2–8 experts per token out of 64+ total experts, keeping active FLOPs per token low.',
      'Auxiliary load-balancing loss (or auxiliary-loss-free bias routing) prevents expert collapse where all tokens route to a single expert.',
      'Shared always-active experts capture universal syntactic and reasoning primitives while routed experts specialize in domain niches.',
    ],
    confidence: 0.99,
  },
  {
    title: 'Speculative Decoding & KV-Cache Quantization',
    category: 'artificial-intelligence',
    tags: ['speculative decoding', 'kv cache', 'fp8', 'int4', 'inference latency', 'pagedattention', 'flashattention'],
    source: 'AURELI Inference Optimization Notes',
    retrievedAt: '2026-11-20',
    summary:
      'Speculative decoding accelerates autoregressive LLM generation 2x–3x with zero mathematical distribution drift by drafting multiple tokens with a small draft model and verifying them in parallel with the target model.',
    verifiedFacts: [
      'Target model verifies K drafted tokens in a single forward pass using modified rejection sampling, preserving exact output distribution.',
      'PagedAttention eliminates KV-cache memory fragmentation by storing attention keys/values in non-contiguous fixed-size blocks.',
      'FP8 / INT4 KV-cache quantization cuts memory bandwidth pressure for 128K+ context windows while retaining >99% perplexity fidelity.',
    ],
    confidence: 0.99,
  },
  {
    title: 'Agentic GraphRAG & Multi-Hop Reasoning Pipelines',
    category: 'artificial-intelligence',
    tags: ['graphrag', 'rag', 'agentic rag', 'knowledge graph', 'embeddings', 'hybrid search', 'reranking'],
    source: 'AURELI Knowledge Systems Spec',
    retrievedAt: '2026-11-20',
    summary:
      'Agentic GraphRAG combines dense vector retrieval, BM25 lexical matching, and entity-relationship knowledge graphs so an autonomous agent can plan multi-hop queries and verify claims before synthesis.',
    verifiedFacts: [
      'Reciprocal Rank Fusion (RRF) merges semantic vector hits with exact lexical BM25 matches before cross-encoder reranking.',
      'Community summaries over knowledge graphs answer global sensemaking questions that standard top-K chunk retrieval misses.',
      'Self-reflective retrieval loops evaluate chunk relevance and rewrite ambiguous queries with resolved pronoun antecedents.',
    ],
    confidence: 0.99,
  },
  {
    title: 'Model Context Protocol (MCP) & Deterministic Tool Calling',
    category: 'artificial-intelligence',
    tags: ['mcp', 'model context protocol', 'tool calling', 'function calling', 'json schema', 'agents', 'ai agent'],
    source: 'AURELI Agentic Systems Architecture',
    retrievedAt: '2026-11-27',
    summary:
      'Model Context Protocol (MCP) standardizes how autonomous AI models discover and invoke external tools, resources, and prompts over JSON-RPC with strict schema contracts and capability isolation.',
    verifiedFacts: [
      'MCP decouples tool providers (MCP Servers) from AI runtimes (MCP Clients) so any model can safely interact with databases, browsers, or APIs.',
      'Strict JSON Schema / Zod parameter validation prevents malformed tool arguments and eliminates prompt-injection parameter tampering.',
      'Eval-driven development tests tool-calling accuracy against golden trajectories before deploying agent upgrades.',
    ],
    confidence: 0.99,
  },
];
