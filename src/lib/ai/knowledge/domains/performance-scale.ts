import type { VerifiedKnowledgeEntry } from '../knowledge-vault';

export const PERFORMANCE_SCALE_KNOWLEDGE: VerifiedKnowledgeEntry[] = [
  {
    title: 'High-Concurrency Architecture for 1,000+ Active Users',
    category: 'performance-scale',
    tags: ['concurrency', '1000 users', 'scale', 'caching', 'ttl', 'lru', 'rate limit', 'stale-while-revalidate', 'backpressure'],
    source: 'AURELI High-Concurrency Engineering Guide',
    retrievedAt: '2026-11-26',
    summary:
      'Supporting 1,000+ concurrent active users without lag requires eliminating per-request database waterfalls, bounding in-memory caches with LRU/TTL eviction, code-splitting heavy client bundles, and enforcing sliding-window rate limits.',
    verifiedFacts: [
      'Bounded LRU/TTL caches (O(1) Map lookup + eviction) absorb repeated read spikes without leaking heap memory.',
      'Parallelizing independent DB queries via Promise.all() cuts API tail latency in half compared to sequential awaits.',
      'Stale-while-revalidate caching lets clients render navigation and dashboards instantaneously while refreshing data quietly in the background.',
      'Lazy-loading heavy modals and secondary views via next/dynamic keeps initial route JS bundles fast under load.',
    ],
    confidence: 0.99,
  },
  {
    title: 'Node.js Event Loop, Non-Blocking I/O & Stream Backpressure',
    category: 'performance-scale',
    tags: ['node.js', 'event loop', 'non-blocking', 'backpressure', 'streams', 'sse', 'connection pooling'],
    source: 'AURELI Runtime Performance Reference',
    retrievedAt: '2026-11-26',
    summary:
      'Node.js scales to thousands of concurrent connections on a single thread by keeping CPU work bounded and offloading network/disk I/O to libuv while respecting ReadableStream backpressure.',
    verifiedFacts: [
      'A single synchronous CPU-heavy loop blocks the entire event loop for all concurrent users; offload or chunk heavy work.',
      'Database connection pools prevent exhausting MySQL/PostgreSQL max_connections during traffic bursts.',
      'Server-Sent Events (SSE) with ReadableStream backpressure ensure slow clients do not buffer unbounded memory on the server.',
    ],
    confidence: 0.99,
  },
];
