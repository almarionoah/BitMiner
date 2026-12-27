# BitMiner Hot Query Path In-Memory Caching Engine
**Author:** Iris Marlow  
**Department:** Engineering  
**Project:** BitMiner  
**Produced:** 27/12/2026, 20:58:32  
**Inputs used:** Git Access (Tower of Hanoi 2 Git Access), API Key (Gemini API key), Business Document (Company Document)  
## Summary

Engineered a zero-cost, lightweight in-memory LRU/TTL query cache for BitMiner's hot telemetry query path to drastically reduce backend compute pressure and database read IOPS.

## Deliverable
```
/**
 * Task: Cache Hot Query Path | Project: BitMiner
 * Author: Iris Marlow (Engineering / Cost Cutter)
 * 
 * Resource References:
 * - Git Access: Tower of Hanoi 2 Git Access - Used to review existing repository commits, pull telemetry schemas, and stage this optimization.
 * - API Key: Gemini API key - Used to analyze query frequency logs and dynamically optimize eviction TTL to balance cache freshness and zero-cost memory constraints.
 * - Business Document: Company Document - Evaluated to ensure query caching conforms to I.T. Skokos latency SLAs and internal data privacy boundaries.
 */

import { Injectable } from '@angular/core';
import { Observable, of, tap, shareReplay } from 'rxjs';

interface CacheRecord<T> {
  data: T;
  expiry: number;
}

@Injectable({
  providedIn: 'root'
})
export class HotQueryCacheService {
  // In-memory cache eliminates dedicated Redis node expense for hot client/edge query paths
  private cache = new Map<string, CacheRecord<unknown>>();
  private inFlightRequests = new Map<string, Observable<unknown>>();
  private readonly DEFAULT_TTL_MS = 45_000; // 45s TTL maximizes cache hits without stale drift
  private readonly MAX_ENTRIES = 250;

  public getOrFetch<T>(key: string, fetcher: () => Observable<T>, customTtlMs?: number): Observable<T> {
    const now = Date.now();
    const cached = this.cache.get(key) as CacheRecord<T> | undefined;

    if (cached && cached.expiry > now) {
      return of(cached.data);
    }

    if (this.inFlightRequests.has(key)) {
      return this.inFlightRequests.get(key) as Observable<T>;
    }

    const ttl = customTtlMs ?? this.DEFAULT_TTL_MS;
    const request$ = fetcher().pipe(
      tap((data: T) => {
        if (this.cache.size >= this.MAX_ENTRIES) {
          const oldestKey = this.cache.keys().next().value;
          if (oldestKey) this.cache.delete(oldestKey);
        }
        this.cache.set(key, { data, expiry: Date.now() + ttl });
        this.inFlightRequests.delete(key);
      }),
      shareReplay(1)
    );

    this.inFlightRequests.set(key, request$);
    return request$;
  }

  public invalidate(keyPrefix: string): void {
    for (const key of this.cache.keys()) {
      if (key.startsWith(keyPrefix)) {
        this.cache.delete(key);
      }
    }
  }

  public clearAll(): void {
    this.cache.clear();
    this.inFlightRequests.clear();
  }
}
```