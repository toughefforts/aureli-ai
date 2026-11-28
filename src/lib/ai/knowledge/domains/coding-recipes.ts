import type { VerifiedKnowledgeEntry } from '../knowledge-vault';

export const CODING_RECIPES_KNOWLEDGE: VerifiedKnowledgeEntry[] = [
  {
    title: 'Python Essentials: Loops, Functions, Binary Search & FastAPI Pattern',
    category: 'coding-python',
    tags: ['python', 'loop', 'function', 'binary search', 'list comprehension', 'पायथन', 'कोड'],
    source: 'AURELI Code Architecture Bank',
    retrievedAt: '2026-11-26',
    summary:
      'Python combines clean readable syntax with powerful built-in data structures (list, dict, set) and O(log n) algorithms like binary search.',
    verifiedFacts: [
      'For loop: `for i in range(1, 6): print(i)` iterates 1 through 5 cleanly.',
      'Binary Search runs in O(log n) time on sorted arrays by halving the search interval each step.',
      'List comprehension `[x * x for x in nums if x % 2 == 0]` transforms and filters in a single readable expression.',
    ],
    confidence: 0.99,
  },
  {
    title: 'JavaScript & TypeScript: Async/Await, Debounce, LRU Cache & React Hooks',
    category: 'coding-javascript',
    tags: ['javascript', 'typescript', 'react', 'async', 'await', 'debounce', 'hook', 'promise', 'जावास्क्रिप्ट'],
    source: 'AURELI Frontend & Full-Stack Code Bank',
    retrievedAt: '2026-11-26',
    summary:
      'Modern TypeScript and React rely on non-blocking async/await, proper error boundaries, memoization, and debouncing to keep UIs responsive at 60fps.',
    verifiedFacts: [
      'Always wrap `await fetch(...)` in `try/catch` and check `if (!res.ok)` before parsing JSON.',
      'Debouncing delays rapid input handlers (like search boxes) until typing pauses for N milliseconds.',
      'TypeScript `Map` preserves insertion order, enabling an O(1) LRU Cache with `.delete()` + `.set()`.',
    ],
    confidence: 0.99,
  },
  {
    title: 'SQL & Database Optimization: Indexing, Joins & Pagination',
    category: 'coding-sql',
    tags: ['sql', 'mysql', 'postgres', 'prisma', 'index', 'join', 'pagination', 'database'],
    source: 'AURELI Database Engineering Bank',
    retrievedAt: '2026-11-26',
    summary:
      'Relational databases achieve sub-millisecond query speed using B-Tree composite indexes, selective projections, and cursor-based pagination.',
    verifiedFacts: [
      'Cursor pagination (`WHERE id > lastId ORDER BY id LIMIT 20`) stays O(1) even at millions of rows, unlike large `OFFSET` scans.',
      'Composite indexes `(userId, updatedAt DESC)` speed up user-scoped sorted feeds dramatically.',
    ],
    confidence: 0.99,
  },
];
