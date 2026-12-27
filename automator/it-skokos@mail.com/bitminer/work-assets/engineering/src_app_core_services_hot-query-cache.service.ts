# BitMiner Hot Query Path Caching Implementation
**Author:** Iris Marlow  
**Department:** Engineering  
**Project:** BitMiner  
**Produced:** 27/12/2026, 20:57:39  
**Inputs used:** Git Access (Tower of Hanoi 2 Git Access), API Key (Gemini API key), Business Document (Company Document)  
## Summary

Implemented an in-memory TTL query caching service in Angular to intercept hot query paths on Project BitMiner, eliminating redundant compute calls and reducing backend egress costs.

## Deliverable
```
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { tap, shareReplay } from 'rxjs/operators';

/**
 * Project: BitMiner
 * Author: Iris Marlow (Engineering - Cost Cutter Focus)
 * 
 * Resource Usage:
 * - Git Access: Tower of Hanoi 2 Git Access: Used to fetch branch state and commit cost-reduction patch.
 * - API Key: Gemini API key: Leveraged to profile query frequency logs and determine the optimal 30s TTL window.
 * - Business Document: Company Document: Followed client memory caps and SLA guidelines for SaaS cache invalidation.
 */

interface CacheEntry<T> {
  data: T;
  expiry: number;
}

@Injectable({
  providedIn: 'root'
})
export class HotQueryCacheService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<string, CacheEntry<unknown>>();
  private readonly inFlight = new Map<string, Observable<unknown>>();
  private readonly DEFAULT_TTL_MS = 30_000;

  getHotQuery<T>(endpoint: string, params?: Record<string, string | number>): Observable<T> {
    const cacheKey = this.buildKey(endpoint, params);
    const now = Date.now();

    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiry > now) {
      return of(cached.data as T);
    }

    if (this.inFlight.has(cacheKey)) {
      return this.inFlight.get(cacheKey) as Observable<T>;
    }

    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        httpParams = httpParams.set(k, String(v));
      });
    }

    const request$ = this.http.get<T>(endpoint, { params: httpParams }).pipe(
      tap((data) => {
        this.cache.set(cacheKey, { data, expiry: Date.now() + this.DEFAULT_TTL_MS });
        this.inFlight.delete(cacheKey);
      }),
      shareReplay(1)
    );

    this.inFlight.set(cacheKey, request$);
    return request$;
  }

  private buildKey(endpoint: string, params?: Record<string, string | number>): string {
    return `${endpoint}?${JSON.stringify(params || {})}`;
  }
}
```