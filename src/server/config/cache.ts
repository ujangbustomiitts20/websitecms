interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  tags: Set<string>;
}

class TaggedCache {
  private store = new Map<string, CacheEntry<unknown>>();
  private hits = 0;
  private misses = 0;

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses++;
      return undefined;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.misses++;
      return undefined;
    }
    this.hits++;
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlSeconds = 300, tags: string[] = []): void {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
      tags: new Set(tags),
    });
  }

  getOrSet<T>(key: string, ttlSeconds: number, tags: string[], factory: () => T): T {
    const existing = this.get<T>(key);
    if (existing !== undefined) return existing;
    const computed = factory();
    this.set(key, computed, ttlSeconds, tags);
    return computed;
  }

  invalidateKey(key: string): void {
    this.store.delete(key);
  }

  invalidateTag(tag: string): number {
    let removed = 0;
    for (const [key, entry] of this.store.entries()) {
      if (entry.tags.has(tag)) {
        this.store.delete(key);
        removed++;
      }
    }
    return removed;
  }

  invalidateTags(tags: string[]): number {
    let total = 0;
    for (const tag of tags) {
      total += this.invalidateTag(tag);
    }
    return total;
  }

  clear(): void {
    this.store.clear();
  }

  stats() {
    const now = Date.now();
    let activeKeys = 0;
    for (const [k, v] of this.store.entries()) {
      if (v.expiresAt <= now) {
        this.store.delete(k);
      } else {
        activeKeys++;
      }
    }
    return {
      activeKeys,
      hits: this.hits,
      misses: this.misses,
      hitRate: this.hits + this.misses > 0 ? Number(((this.hits / (this.hits + this.misses)) * 100).toFixed(2)) : 0,
    };
  }
}

export const cache = new TaggedCache();
