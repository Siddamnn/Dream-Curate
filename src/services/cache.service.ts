import { CategorizedVideos } from '@/types';

/**
 * Cache entry structure for search results
 */
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

/**
 * Search result cache entry
 */
interface SearchResultCacheEntry extends CacheEntry<CategorizedVideos> {
  query: string;
  videoCount: number;
}

/**
 * Cache configuration
 */
interface CacheConfig {
  maxEntries: number;
  defaultTTL: number; // Time to live in milliseconds
  storageKey: string;
}

/**
 * Cache service for managing search results and other cached data
 * Implements localStorage-based caching with TTL and size limits
 */
export class CacheService {
  private config: CacheConfig;

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = {
      maxEntries: 20,
      defaultTTL: 30 * 60 * 1000, // 30 minutes
      storageKey: 'youtube-curator-cache',
      ...config
    };
  }

  /**
   * Get cached search results
   */
  getSearchResults(query: string): CategorizedVideos | null {
    try {
      const cache = this.getCache();
      const normalizedQuery = this.normalizeQuery(query);
      const entry = cache.searchResults?.[normalizedQuery];

      if (!entry) {
        return null;
      }

      // Check if entry has expired
      if (Date.now() > entry.expiresAt) {
        this.removeSearchResults(query);
        return null;
      }

      // Update access time for LRU behavior
      entry.timestamp = Date.now();
      this.saveCache(cache);

      return entry.data;
    } catch (error) {
      console.warn('Failed to get cached search results:', error);
      return null;
    }
  }

  /**
   * Cache search results
   */
  setSearchResults(query: string, results: CategorizedVideos, ttl?: number): void {
    try {
      const cache = this.getCache();
      const normalizedQuery = this.normalizeQuery(query);
      const now = Date.now();
      const expiresAt = now + (ttl || this.config.defaultTTL);

      // Count non-null videos
      const videoCount = Object.values(results).filter(v => v !== null).length;

      // Initialize searchResults if it doesn't exist
      if (!cache.searchResults) {
        cache.searchResults = {};
      }

      // Add new entry
      cache.searchResults[normalizedQuery] = {
        data: results,
        timestamp: now,
        expiresAt,
        query: normalizedQuery,
        videoCount
      };

      // Cleanup old entries if we exceed max entries
      this.cleanupCache(cache);

      this.saveCache(cache);
    } catch (error) {
      console.warn('Failed to cache search results:', error);
    }
  }

  /**
   * Remove specific search results from cache
   */
  removeSearchResults(query: string): void {
    try {
      const cache = this.getCache();
      const normalizedQuery = this.normalizeQuery(query);
      
      if (cache.searchResults?.[normalizedQuery]) {
        delete cache.searchResults[normalizedQuery];
        this.saveCache(cache);
      }
    } catch (error) {
      console.warn('Failed to remove cached search results:', error);
    }
  }

  /**
   * Get all cached search queries
   */
  getCachedQueries(): string[] {
    try {
      const cache = this.getCache();
      if (!cache.searchResults) {
        return [];
      }

      return Object.values(cache.searchResults)
        .sort((a, b) => b.timestamp - a.timestamp)
        .map(entry => entry.query);
    } catch (error) {
      console.warn('Failed to get cached queries:', error);
      return [];
    }
  }

  /**
   * Clear all cached data
   */
  clearCache(): void {
    try {
      localStorage.removeItem(this.config.storageKey);
    } catch (error) {
      console.warn('Failed to clear cache:', error);
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): {
    totalEntries: number;
    totalSize: number;
    oldestEntry: number | null;
    newestEntry: number | null;
  } {
    try {
      const cache = this.getCache();
      const entries = Object.values(cache.searchResults || {});
      
      if (entries.length === 0) {
        return {
          totalEntries: 0,
          totalSize: 0,
          oldestEntry: null,
          newestEntry: null
        };
      }

      const timestamps = entries.map(e => e.timestamp);
      const cacheString = JSON.stringify(cache);
      
      return {
        totalEntries: entries.length,
        totalSize: new Blob([cacheString]).size,
        oldestEntry: Math.min(...timestamps),
        newestEntry: Math.max(...timestamps)
      };
    } catch (error) {
      console.warn('Failed to get cache stats:', error);
      return {
        totalEntries: 0,
        totalSize: 0,
        oldestEntry: null,
        newestEntry: null
      };
    }
  }

  /**
   * Get the cache object from localStorage
   */
  private getCache(): {
    searchResults?: Record<string, SearchResultCacheEntry>;
    version?: string;
  } {
    try {
      const stored = localStorage.getItem(this.config.storageKey);
      if (!stored) {
        return { version: '1.0' };
      }

      const cache = JSON.parse(stored);
      
      // Handle version migrations if needed
      if (!cache.version) {
        cache.version = '1.0';
      }

      return cache;
    } catch (error) {
      console.warn('Failed to parse cache, resetting:', error);
      return { version: '1.0' };
    }
  }

  /**
   * Save cache object to localStorage
   */
  private saveCache(cache: { searchResults?: Record<string, SearchResultCacheEntry>; version?: string }): void {
    try {
      const cacheString = JSON.stringify(cache);
      localStorage.setItem(this.config.storageKey, cacheString);
    } catch (error) {
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        // Storage quota exceeded, clear old entries and try again
        console.warn('Storage quota exceeded, clearing old cache entries');
        this.clearOldEntries(cache, Math.floor(this.config.maxEntries / 2));
        
        try {
          const reducedCacheString = JSON.stringify(cache);
          localStorage.setItem(this.config.storageKey, reducedCacheString);
        } catch (retryError) {
          console.error('Failed to save cache even after cleanup:', retryError);
          this.clearCache();
        }
      } else {
        console.warn('Failed to save cache:', error);
      }
    }
  }

  /**
   * Cleanup cache by removing expired and excess entries
   */
  private cleanupCache(cache: { searchResults?: Record<string, SearchResultCacheEntry>; version?: string }): void {
    if (!cache.searchResults) {
      return;
    }

    const now = Date.now();
    const entries = Object.entries(cache.searchResults) as [string, SearchResultCacheEntry][];

    // Remove expired entries
    const validEntries = entries.filter(([, entry]) => now <= entry.expiresAt);

    // If we still have too many entries, remove oldest ones
    if (validEntries.length > this.config.maxEntries) {
      validEntries.sort(([, a], [, b]) => b.timestamp - a.timestamp);
      validEntries.splice(this.config.maxEntries);
    }

    // Rebuild cache with valid entries
    cache.searchResults = Object.fromEntries(validEntries);
  }

  /**
   * Clear old entries to free up space
   */
  private clearOldEntries(cache: { searchResults?: Record<string, SearchResultCacheEntry>; version?: string }, keepCount: number): void {
    if (!cache.searchResults) {
      return;
    }

    const entries = Object.entries(cache.searchResults) as [string, SearchResultCacheEntry][];
    entries.sort(([, a], [, b]) => b.timestamp - a.timestamp);
    
    const entriesToKeep = entries.slice(0, keepCount);
    cache.searchResults = Object.fromEntries(entriesToKeep);
  }

  /**
   * Normalize query for consistent caching
   */
  private normalizeQuery(query: string): string {
    return query.trim().toLowerCase();
  }
}

// Export singleton instance
export const cacheService = new CacheService();