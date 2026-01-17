/**
 * Simple in-memory cache for Figma API responses
 * 
 * In production, replace with Redis or similar persistent cache
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

class FigmaCache {
  private cache: Map<string, CacheEntry<any>> = new Map();
  private defaultTTL: number;

  constructor(defaultTTLSeconds: number = 3600) {
    this.defaultTTL = defaultTTLSeconds * 1000; // Convert to milliseconds
  }

  /**
   * Get value from cache
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }

    // Check if expired
    if (Date.now() > entry.expiresAt) {
      console.log(`[Figma Cache] Cache expired for key: ${key}`);
      this.cache.delete(key);
      return null;
    }

    console.log(`[Figma Cache] ✓ Cache HIT for key: ${key}`);
    return entry.data as T;
  }

  /**
   * Set value in cache with TTL
   */
  set<T>(key: string, data: T, ttlSeconds?: number): void {
    const ttl = ttlSeconds ? ttlSeconds * 1000 : this.defaultTTL;
    const expiresAt = Date.now() + ttl;

    this.cache.set(key, { data, expiresAt });
    
    console.log(`[Figma Cache] ✓ Cached key: ${key} (TTL: ${ttl / 1000}s, expires: ${new Date(expiresAt).toISOString()})`);
  }

  /**
   * Check if key exists and is not expired
   */
  has(key: string): boolean {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return false;
    }

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  /**
   * Delete specific key
   */
  delete(key: string): void {
    this.cache.delete(key);
    console.log(`[Figma Cache] Deleted key: ${key}`);
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear();
    console.log('[Figma Cache] Cleared all cache');
  }

  /**
   * Get cache statistics
   */
  getStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }

  /**
   * Clean up expired entries
   */
  cleanup(): void {
    const now = Date.now();
    let cleaned = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      console.log(`[Figma Cache] Cleaned up ${cleaned} expired entries`);
    }
  }
}

// Singleton instance
const figmaCache = new FigmaCache(3600); // 1 hour default TTL

// Run cleanup every 5 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    figmaCache.cleanup();
  }, 5 * 60 * 1000);
}

export default figmaCache;

