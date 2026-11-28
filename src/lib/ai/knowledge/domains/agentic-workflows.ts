import type { VerifiedKnowledgeEntry } from '../knowledge-vault';

export const AGENTIC_WORKFLOWS_KNOWLEDGE: VerifiedKnowledgeEntry[] = [
  {
    title: 'ReAct, Tree-of-Thoughts & Self-Correcting Agent Loops',
    category: 'agentic-ai',
    tags: ['react', 'tree of thoughts', 'agent', 'tool calling', 'planning', 'reflection', 'autonomous', 'zod'],
    source: 'AURELI Agentic Systems Architecture',
    retrievedAt: '2026-11-26',
    summary:
      'Autonomous AI agents interleave Reasoning and Acting (ReAct) with structured tool contracts, Tree-of-Thoughts branch evaluation, and self-correcting verification before returning final answers.',
    verifiedFacts: [
      'ReAct grounds reasoning in real tool observations (search, code execution, database queries) rather than parametric guesswork.',
      'Structured outputs enforced via JSON Schema / Zod guarantee deterministic, type-safe tool arguments at runtime.',
      'Self-reflection loops inspect intermediate results for contradictions, missing edge cases, or pronoun ambiguity before synthesis.',
    ],
    confidence: 0.99,
  },
  {
    title: 'Multi-Agent Delegation & Context Isolation',
    category: 'agentic-ai',
    tags: ['multi-agent', 'orchestration', 'subagent', 'context window', 'delegation', 'handoff'],
    source: 'AURELI Multi-Agent Design Guide',
    retrievedAt: '2026-11-26',
    summary:
      'Multi-agent architectures split complex goals across specialized subagents with isolated context windows, preventing context pollution and enabling parallel execution.',
    verifiedFacts: [
      'Each subagent receives only the scoped brief and tools required for its subtask, reducing token overhead and distraction.',
      'Coordinator agents aggregate verified outputs from parallel workers and resolve conflicts before final delivery.',
    ],
    confidence: 0.99,
  },
];
