/**
 * Bounded-size in-memory TTL/LRU cache designed for high-concurrency Node.js runtimes.
 * Prevents unbounded memory growth under 1,000+ concurrent active users.
 */

interface CacheEntry<V> {
  value: V;
  expiresAt: number;
}

export class BoundedTTLCache<V> {
  private readonly maxEntries: number;
  private readonly store = new Map<string, CacheEntry<V>>();

  constructor(maxEntries: number = 2000) {
    this.maxEntries = Math.max(10, maxEntries);
  }

  get(key: string): V | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }

    // Refresh LRU order
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: V, ttlMs: number): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      // Evict oldest entry (first key in Map iteration order)
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}
