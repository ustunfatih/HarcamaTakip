/**
 * IndexedDB-based cache service for YNAB API responses
 * Provides persistent caching with TTL (time-to-live) support
 */

const DB_NAME = 'harcama-takip-cache';
const DB_VERSION = 1;
const STORE_NAME = 'api-cache';

// Default TTL: 5 minutes for API data
const DEFAULT_TTL_MS = 5 * 60 * 1000;

interface CacheEntry<T> {
  key: string;
  data: T;
  cachedAt: number;
  ttl: number;
}

class CacheService {
  private db: IDBDatabase | null = null;
  private initPromise: Promise<void> | null = null;

  /**
   * Initialize IndexedDB connection
   */
  async init(): Promise<void> {
    if (this.db) return;

    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        console.warn('IndexedDB not supported, caching disabled');
        resolve();
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('Failed to open IndexedDB:', request.error);
        resolve(); // Don't fail, just disable caching
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create object store if it doesn't exist
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'key' });
          store.createIndex('cachedAt', 'cachedAt', { unique: false });
        }
      };
    });

    return this.initPromise;
  }

  /**
   * Generate cache key from budget, account, and date range
   */
  generateKey(
    endpoint: string,
    budgetId?: string,
    accountId?: string,
    startDate?: string,
    endDate?: string
  ): string {
    const parts = [endpoint];
    if (budgetId) parts.push(budgetId);
    if (accountId) parts.push(accountId);
    if (startDate) parts.push(startDate);
    if (endDate) parts.push(endDate);
    return parts.join(':');
  }

  /**
   * Get cached data if valid (not expired)
   */
  async get<T>(key: string): Promise<T | null> {
    await this.init();
    if (!this.db) return null;

    return new Promise((resolve) => {
      try {
        const transaction = this.db!.transaction(STORE_NAME, 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(key);

        request.onsuccess = () => {
          const entry = request.result as CacheEntry<T> | undefined;

          if (!entry) {
            resolve(null);
            return;
          }

          // Check if entry has expired
          const now = Date.now();
          if (now - entry.cachedAt > entry.ttl) {
            // Entry expired, delete it
            this.delete(key);
            resolve(null);
            return;
          }

          resolve(entry.data);
        };

        request.onerror = () => {
          console.error('Cache get error:', request.error);
          resolve(null);
        };
      } catch (e) {
        console.error('Cache get exception:', e);
        resolve(null);
      }
    });
  }

  /**
   * Store data in cache with TTL
   */
  async set<T>(key: string, data: T, ttlMs: number = DEFAULT_TTL_MS): Promise<void> {
    await this.init();
    if (!this.db) return;

    return new Promise((resolve) => {
      try {
        const transaction = this.db!.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);

        const entry: CacheEntry<T> = {
          key,
          data,
          cachedAt: Date.now(),
          ttl: ttlMs,
        };

        const request = store.put(entry);

        request.onsuccess = () => resolve();
        request.onerror = () => {
          console.error('Cache set error:', request.error);
          resolve();
        };
      } catch (e) {
        console.error('Cache set exception:', e);
        resolve();
      }
    });
  }

  /**
   * Delete a specific cache entry
   */
  async delete(key: string): Promise<void> {
    await this.init();
    if (!this.db) return;

    return new Promise((resolve) => {
      try {
        const transaction = this.db!.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(key);

        request.onsuccess = () => resolve();
        request.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }

  /**
   * Clear all cached data
   */
  async clear(): Promise<void> {
    await this.init();
    if (!this.db) return;

    return new Promise((resolve) => {
      try {
        const transaction = this.db!.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.clear();

        request.onsuccess = () => {
          console.log('Cache cleared');
          resolve();
        };
        request.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<{ count: number; oldestEntry: Date | null }> {
    await this.init();
    if (!this.db) return { count: 0, oldestEntry: null };

    return new Promise((resolve) => {
      try {
        const transaction = this.db!.transaction(STORE_NAME, 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const countRequest = store.count();
        const index = store.index('cachedAt');
        const cursorRequest = index.openCursor();

        let count = 0;
        let oldestEntry: Date | null = null;

        countRequest.onsuccess = () => {
          count = countRequest.result;
        };

        cursorRequest.onsuccess = () => {
          const cursor = cursorRequest.result;
          if (cursor) {
            const entry = cursor.value as CacheEntry<unknown>;
            oldestEntry = new Date(entry.cachedAt);
          }
        };

        transaction.oncomplete = () => {
          resolve({ count, oldestEntry });
        };

        transaction.onerror = () => {
          resolve({ count: 0, oldestEntry: null });
        };
      } catch (e) {
        resolve({ count: 0, oldestEntry: null });
      }
    });
  }

  /**
   * Clean up expired entries
   */
  async cleanup(): Promise<number> {
    await this.init();
    if (!this.db) return 0;

    return new Promise((resolve) => {
      try {
        const transaction = this.db!.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.openCursor();
        let deletedCount = 0;
        const now = Date.now();

        request.onsuccess = () => {
          const cursor = request.result;
          if (cursor) {
            const entry = cursor.value as CacheEntry<unknown>;
            if (now - entry.cachedAt > entry.ttl) {
              cursor.delete();
              deletedCount++;
            }
            cursor.continue();
          }
        };

        transaction.oncomplete = () => {
          if (deletedCount > 0) {
            console.log(`Cleaned up ${deletedCount} expired cache entries`);
          }
          resolve(deletedCount);
        };

        transaction.onerror = () => resolve(0);
      } catch (e) {
        resolve(0);
      }
    });
  }
}

// Export singleton instance
export const cacheService = new CacheService();
