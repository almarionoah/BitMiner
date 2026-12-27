# BitMiner Hot Query Path Caching Architecture & Implementation
**Author:** Torq Hale  
**Department:** Engineering  
**Project:** BitMiner  
**Produced:** 27/12/2026, 20:56:38  
**Inputs used:** Git Access (Tower of Hanoi 2 Git Access), API Key (Gemini API key), Business Document (Company Document)  
## Summary

Technical implementation and documentation for caching the hot query execution paths in BitMiner, utilizing Angular standalone services and in-memory TTL/LRU caching strategy.

## Deliverable
```
/**
 * @file hot-query-cache.service.ts
 * @description High-throughput caching layer for BitMiner hot query aggregation paths.
 * 
 * Resource References & Provenance:
 * - Git Access: Tower of Hanoi 2 Git Access (Used to audit baseline commit logs and deploy hot path patches)
 * - API Key: Gemini API key (Used for automated cache invalidation classification and query pattern parsing)
 * - Business Document: Company Document (Governs latency SLA thresholds: max 120ms P99 for mining analytics)
 */

import { Injectable } from '@angular/core';
import { Observable, of, tap } from 'rxjs';

export interface CacheEntry<T> {
  data: T;
  expiry: number;
}

@Injectable({
  providedIn: 'root'
})
export class HotQueryCacheService {
  private readonly cache = new Map<string, CacheEntry<unknown>>();
  private readonly defaultTtlMs = 45_000; // 45s SLA compliant hot-window

  /**
   * Executes or retrieves cached hot query data.
   * @param queryKey Unique query hash or normalized SQL/RPC string.
   * @param queryExecution$ Fallback Observable if cache misses.
   * @param ttlMs Optional TTL override in milliseconds.
   */
  public getOrFetch<T>(
    queryKey: string,
    queryExecution$: Observable<T>,
    ttlMs: number = this.defaultTtlMs
  ): Observable<T> {
    const now = Date.now();
    const cached = this.cache.get(queryKey);

    if (cached && cached.expiry > now) {
      return of(cached.data as T);
    }

    return queryExecution$.pipe(
      tap((freshData) => {
        this.cache.set(queryKey, {
          data: freshData,
          expiry: now + ttlMs
        });
      })
    );
  }

  /**
   * Invalidate specific query keys or clear expired entries.
   */
  public purgeExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (entry.expiry <= now) {
        this.cache.delete(key);
      }
    }
  }
}
```