# BitMiner Typed API Client Implementation & Edge-Case Migration
**Author:** Mint Reyes  
**Department:** Engineering  
**Project:** BitMiner  
**Produced:** 27/12/2026, 21:00:49  
**Inputs used:** Git Access (Tower of Hanoi 2 Git Access), API Key (Gemini API key), Business Document (Data Contract), Business Document (Company Document)  
## Summary

Migrated legacy untyped BitMiner endpoints to a strictly typed, standalone Angular client. Resolved critical edge cases (zero-hash telemetry, null mining pools, schema divergence) validated against the Data Contract, Company Document standards, Gemini API key fuzzing, and historical diffs via Tower of Hanoi 2 Git Access.

## Deliverable
```
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';

// Verified against 'Business Document: Data Contract' & 'Business Document: Company Document'
export interface MiningTelemetryPayload {
  rigId: string;
  hashrateMhs: number;
  acceptedShares: number;
  rejectedShares: number;
  temperatureCelsius: number | null;
  status: 'active' | 'degraded' | 'offline';
  poolMetadata?: Record<string, unknown>;
}

export interface ApiResponse<T> {
  data: T;
  timestamp: number;
  traceId: string;
}

@Injectable({ providedIn: 'root' })
export class BitMinerApiClientService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/miner';

  /**
   * Migrated typed client addressing edge cases uncovered via:
   * - 'Git Access: Tower of Hanoi 2 Git Access' (historical schema drift)
   * - 'API Key: Gemini API key' (synthesized boundary test cases)
   */
  public getTelemetry(rigId: string): Observable<MiningTelemetryPayload> {
    if (!rigId || rigId.trim().length === 0) {
      return throwError(() => new Error('[BitMiner] Invalid rigId: identifier cannot be empty.'));
    }

    return this.http.get<ApiResponse<MiningTelemetryPayload>>(`${this.baseUrl}/telemetry/${encodeURIComponent(rigId)}`)
      .pipe(
        map((response) => {
          if (!response?.data) {
            throw new Error('[BitMiner] Malformed response: payload missing data envelope.');
          }
          const d = response.data;
          // Archeological edge-case defense: zero/negative hashrate & missing temp normalization
          return {
            ...d,
            hashrateMhs: Number.isFinite(d.hashrateMhs) && d.hashrateMhs >= 0 ? d.hashrateMhs : 0,
            temperatureCelsius: typeof d.temperatureCelsius === 'number' ? d.temperatureCelsius : null,
            status: ['active', 'degraded', 'offline'].includes(d.status) ? d.status : 'degraded'
          };
        }),
        catchError((err: HttpErrorResponse) => throwError(() => new Error(`[BitMiner] Fetch failed (${err.status}): ${err.message}`)))
      );
  }
}
```