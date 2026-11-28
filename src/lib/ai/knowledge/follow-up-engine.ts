/**
 * Context-aware, non-repeating related follow-up question engine.
 * Guarantees that no question previously asked or shown in the current
 * conversation session is ever surfaced again.
 */

interface TopicPool {
  keywords: string[];
  questions: string[];
}

const TOPIC_POOLS: TopicPool[] = [
  {
    keywords: ['aureli', 'nexus', 'sachin', 'founder', 'platform', 'workspace'],
    questions: [
      'How does NEXUS route queries across multiple reasoning modes?',
      'What makes Aureli 4K Studio different from standard image tools?',
      'How does Aureli protect personal API keys inside the Vault?',
      'What inspired Sachin Sharma to unify chat, voice, and 4K studio?',
      'How does Aureli achieve sub-second conversational voice latency?',
      'How does Aureli run 100% locally with zero external APIs?',
    ],
  },
  {
    keywords: ['moe', 'llm', 'deepseek', 'grpo', 'rag', 'kv', 'speculative', 'ai', 'model', 'transformer', 'reasoning'],
    questions: [
      'How does Speculative Decoding speed up LLM output without losing accuracy?',
      'Why does Mixture-of-Experts (MoE) reduce inference cost per token?',
      'How does PagedAttention solve KV-cache memory fragmentation?',
      'What is the difference between GraphRAG and standard vector RAG?',
      'How does DeepSeek-R1 GRPO remove the need for a Critic model?',
      'When should you quantize weights to INT4 vs FP8?',
    ],
  },
  {
    keywords: ['security', 'vault', 'aes', 'encrypt', 'quantum', 'ml-kem', 'zk', 'idor', 'auth', 'privacy', 'jwt'],
    questions: [
      'Why is reusing an IV catastrophic in AES-256-GCM encryption?',
      'How does hybrid X25519 + ML-KEM defend against Harvest Now, Decrypt Later?',
      'What is the difference between zk-SNARKs and zk-STARKs?',
      'How do you prevent IDOR vulnerabilities in multi-tenant APIs?',
      'Why should JWT signatures always use timing-safe comparison?',
      'How does Content-Security-Policy prevent stored XSS in SVG uploads?',
    ],
  },
  {
    keywords: ['next', 'react', 'api', 'zod', 'code', 'typescript', 'raft', 'crdt', 'system', 'database', 'prisma', 'scale'],
    questions: [
      'How does Next.js 15 Streaming SSR avoid data-fetching waterfalls?',
      'How does Raft prevent split-brain writes during leader election?',
      'When are CRDTs better than Operational Transformation for live editing?',
      'How do you design an idempotent payment webhook handler?',
      'What are the trade-offs between cursor-based and offset pagination?',
      'How can Zod runtime schemas protect TypeScript API routes?',
    ],
  },
  {
    keywords: ['4k', 'image', 'diffusion', 'lanczos', 'studio', 'aspect', 'render', 'visual'],
    questions: [
      'Why does Lanczos3 resampling preserve sharper edges than bilinear scaling?',
      'How does unsharp masking enhance 4K textures?',
      'Which aspect ratios work best for cinematic vs vertical social visuals?',
      'How does Aureli synthesize 4K visuals locally using Sharp?',
    ],
  },
  {
    keywords: ['voice', 'audio', 'speech', 'hindi', 'hinglish', 'latency', 'stream', 'vad', 'webrtc'],
    questions: [
      'How does dual-stream audio keep voice response latency under 180ms?',
      'How does Silero-style neural VAD detect natural end-of-turn pauses?',
      'How does Aureli clean markdown symbols before speech synthesis?',
      'How does NEXUS switch naturally between English, Hindi, and other languages?',
    ],
  },
  {
    keywords: ['agent', 'react', 'tool', 'planning', 'multi-agent', 'subagent', 'delegation'],
    questions: [
      'How does the ReAct loop ground AI reasoning in real tool observations?',
      'Why does multi-agent context isolation prevent prompt distraction?',
      'How do Tree-of-Thoughts and self-reflection reduce reasoning errors?',
    ],
  },
  {
    keywords: ['concurrency', '1000', 'scale', 'cache', 'ttl', 'lru', 'rate', 'latency', 'backpressure', 'pool'],
    questions: [
      'How does bounded LRU/TTL caching prevent memory leaks at 1,000+ users?',
      'Why does ReadableStream backpressure protect servers during AI streaming?',
      'How does stale-while-revalidate make navigation feel instant?',
      'How do sliding-window rate limiters protect expensive AI endpoints?',
    ],
  },
  {
    keywords: ['quantum', 'black hole', 'space', 'neuro', 'brain', 'क्वांटम', 'ब्लैक होल', 'मस्तिष्क'],
    questions: [
      'How does Grover quantum search achieve quadratic speedup?',
      'What happens at the event horizon of a black hole?',
      'How does synaptic plasticity inspire artificial neural networks?',
    ],
  },
  {
    keywords: ['skill', 'skills-atlas', 'agent.md', 'tdd', 'adr', 'vetting', 'prompt injection'],
    questions: [
      'How does Skills-Atlas detect high-risk and typosquatted agent skills?',
      'Why is context-window budgeting important when loading multiple SKILL.md files?',
      'What should every Architecture Decision Record (ADR) include?',
    ],
  },
];

const GENERAL_FRONTIER_POOL: string[] = [
  'Explain how attention sinks stabilize ultra-long context windows',
  'Compare WebSockets vs Server-Sent Events (SSE) for AI streaming',
  'How do vector databases use HNSW graphs for sub-10ms similarity search?',
  'What is the CAP theorem trade-off in globally replicated databases?',
  'How does eBPF enable zero-overhead observability in Linux kernels?',
  'Explain how OAuth 2.0 PKCE protects browser and mobile login flows',
  'How do you benchmark and eliminate Cumulative Layout Shift (CLS) in React?',
  'What makes edge computing faster for real-time AI inference routing?',
];

function normalizeQuestion(q: string): string {
  return q.trim().toLowerCase().replace(/[?.!]+$/, '');
}

/**
 * Selects up to `count` fresh, contextually relevant follow-up questions
 * that have NOT been asked by the user or shown earlier in this session.
 */
export function selectUniqueFollowUps(
  contextText: string,
  seenQuestions: Set<string>,
  count: number = 3
): string[] {
  const lower = contextText.toLowerCase();
  const scoredPools = TOPIC_POOLS.map((pool) => {
    const score = pool.keywords.reduce(
      (acc, kw) => (lower.includes(kw) ? acc + 1 : acc),
      0
    );
    return { pool, score };
  }).sort((a, b) => b.score - a.score);

  const candidates: string[] = [];

  for (const { pool, score } of scoredPools) {
    if (score > 0) {
      candidates.push(...pool.questions);
    }
  }

  candidates.push(...GENERAL_FRONTIER_POOL);
  for (const { pool, score } of scoredPools) {
    if (score === 0) {
      candidates.push(...pool.questions);
    }
  }

  const picked: string[] = [];
  for (const q of candidates) {
    const norm = normalizeQuestion(q);
    if (!seenQuestions.has(norm)) {
      seenQuestions.add(norm);
      picked.push(q);
      if (picked.length >= count) break;
    }
  }

  return picked;
}

export function markQuestionSeen(seenQuestions: Set<string>, question: string): void {
  const norm = normalizeQuestion(question);
  if (norm) {
    seenQuestions.add(norm);
  }
}

/**
 * Dynamically generates unique, context-aware Next-Step Command chips
 * tailored to the user's latest prompt, detected intent, and assistant output.
 */
export function generateDynamicNextSteps(
  userPrompt: string,
  assistantResponse: string,
  seenCommands: Set<string>,
  count: number = 3
): string[] {
  const combined = `${userPrompt}\n${assistantResponse}`.toLowerCase();
  const isHindi = /[\u0900-\u097F]/.test(userPrompt);
  const isHinglish = /\b(?:kya|kaise|kyun|batao|samjhao|karo|chahiye|hai|hain|me|aur)\b/i.test(userPrompt);
  const hasCode = /```[\s\S]*?```/.test(assistantResponse);
  const isComparison = /\b(?:vs|versus|compare|difference|fark|antar)\b|\|.*\|.*\|/i.test(combined);

  // Extract a clean short topic label from the first markdown heading or user prompt
  const headingMatch = assistantResponse.match(/^###\s+([^\n—\-]+)/m);
  const rawTopic = (headingMatch?.[1] || userPrompt)
    .replace(/[*_`#?]/g, '')
    .trim()
    .slice(0, 36);
  const topic = rawTopic.length > 2 ? rawTopic : 'this topic';

  const dynamicCandidates: string[] = [];

  if (hasCode) {
    if (isHinglish || isHindi) {
      dynamicCandidates.push(
        `Is code me unit tests aur error handling add karo`,
        `Is code ki time aur space complexity optimize karo`,
        `Is code ko line-by-line Hinglish me samjhao`,
        `Isi logic ka production-ready alternative dikhao`
      );
    } else {
      dynamicCandidates.push(
        `Add unit tests and edge-case guards for this code`,
        `Optimize time and memory complexity`,
        `Explain this implementation line by line`,
        `Show an alternative production pattern`
      );
    }
  } else if (isComparison) {
    if (isHinglish || isHindi) {
      dynamicCandidates.push(
        `Recommended option ke liye starter code banao`,
        `Real-world project me migration checklist do`,
        `Performance aur cost trade-offs detail me samjhao`
      );
    } else {
      dynamicCandidates.push(
        `Generate starter code for the recommended option`,
        `Provide a step-by-step migration checklist`,
        `Deep dive into production cost and latency trade-offs`
      );
    }
  } else {
    if (isHinglish || isHindi) {
      dynamicCandidates.push(
        `${topic} ka ek real-world example aur code dikhao`,
        `${topic} ke pros, cons aur limitations batao`,
        `${topic} ko step-by-step kaise apply karein?`,
        `${topic} ko kisi similar technology se compare karo`
      );
    } else {
      dynamicCandidates.push(
        `Show a practical real-world example of ${topic}`,
        `Explain key limitations and edge cases of ${topic}`,
        `Give a step-by-step implementation guide for ${topic}`,
        `Explain ${topic} simply in Hinglish`
      );
    }
  }

  // Blend in non-repeating domain-specific questions from TOPIC_POOLS
  const poolMatches = selectUniqueFollowUps(combined, new Set(seenCommands), 2);
  const allCandidates = [...dynamicCandidates, ...poolMatches];

  const picked: string[] = [];
  for (const cmd of allCandidates) {
    const norm = normalizeQuestion(cmd);
    if (!seenCommands.has(norm)) {
      seenCommands.add(norm);
      picked.push(cmd);
      if (picked.length >= count) break;
    }
  }

  return picked;
}
