import type { VerifiedKnowledgeEntry } from '../knowledge-vault';

export const SYSTEMS_SCALE_KNOWLEDGE: VerifiedKnowledgeEntry[] = [
  {
    title: 'Raft Distributed Consensus & Leader Election',
    category: 'distributed-systems',
    tags: ['raft', 'consensus', 'paxos', 'distributed systems', 'leader election', 'log replication', 'quorum'],
    source: 'AURELI Distributed Systems Reference',
    retrievedAt: '2026-11-20',
    summary:
      'Raft achieves fault-tolerant replicated state machine consensus by decomposing the problem into leader election, log replication, and safety invariants.',
    verifiedFacts: [
      'Randomized election timeouts (typically 150ms–300ms) prevent split-vote livelocks during leader failover.',
      'A log entry is committed only when replicated on a strict majority quorum (N/2 + 1) of cluster nodes.',
      'Monotonic term numbers act as logical clocks to detect stale leaders and prevent split-brain writes.',
    ],
    confidence: 0.99,
  },
  {
    title: 'CRDTs (Conflict-Free Replicated Data Types) for Real-Time Collaboration',
    category: 'distributed-systems',
    tags: ['crdt', 'collaboration', 'eventual consistency', 'yjs', 'automerge', 'lww', 'operational transform'],
    source: 'AURELI Collaborative Systems Spec',
    retrievedAt: '2026-11-20',
    summary:
      'CRDTs allow distributed clients to edit shared state concurrently offline or over high-latency networks and merge updates deterministically without a central lock server.',
    verifiedFacts: [
      'State-based (CvRDT) and operation-based (CmRDT) designs guarantee Strong Eventual Consistency via commutative, associative, idempotent merge functions.',
      'Sequence CRDTs (like YATA or RGA) resolve concurrent text insertions at the same cursor index deterministically across all peers.',
    ],
    confidence: 0.99,
  },
  {
    title: 'Next.js 15 App Router, Streaming SSR & Edge Isolation',
    category: 'web-engineering',
    tags: ['nextjs', 'next.js 15', 'app router', 'streaming', 'rsc', 'react server components', 'suspense'],
    source: 'AURELI Platform Architecture',
    retrievedAt: '2026-11-20',
    summary:
      'Next.js 15 App Router pairs React Server Components with HTTP chunked streaming so static shells render immediately while dynamic data boundaries stream progressively.',
    verifiedFacts: [
      'React Server Components execute strictly on the server with zero client JS bundle overhead for data fetching and validation.',
      'Suspense boundaries enable out-of-order HTML streaming and eliminate waterfall blocking on slow database or AI calls.',
      'Route Handlers with Zod runtime validation enforce strict schema contracts at the API boundary.',
    ],
    confidence: 0.99,
  },
  {
    title: 'PostgreSQL Indexing (B-Tree, GIN), Redis Caching & JavaScript Event Loop',
    category: 'systems-engineering',
    tags: ['postgresql', 'postgres', 'redis', 'caching', 'b-tree', 'gin', 'javascript', 'closures', 'event loop', 'indexing'],
    source: 'AURELI Systems & Database Engineering Reference',
    retrievedAt: '2026-11-27',
    summary:
      'High-throughput backends combine PostgreSQL B-Tree/GIN indexing and EXPLAIN ANALYZE query tuning with Redis Cache-Aside and Token Bucket rate limiting, while JavaScript achieves non-blocking I/O via its single-threaded Event Loop and lexical closures.',
    verifiedFacts: [
      'Composite B-Tree indexes follow the Equality-Sort-Range rule, turning O(N) sequential table scans into O(log N) index lookups.',
      'Redis Cache-Aside reads cache first, populates on miss with bounded TTLs, and prevents cache stampedes using single-flight locking.',
      'JavaScript closures allow an inner function to retain lexical access to its outer scope variables even after the outer function returns.',
      'The JS Event Loop drains the microtask queue (Promises) completely before advancing to the next macrotask (timers, I/O callbacks).',
    ],
    confidence: 0.99,
  },
];
