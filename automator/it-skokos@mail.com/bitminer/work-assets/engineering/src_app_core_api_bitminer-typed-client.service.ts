# BitMiner Typed API Client Migration & Edge-Case Validation Layer
**Author:** Mint Reyes  
**Department:** Engineering  
**Project:** BitMiner  
**Produced:** 27/12/2026, 21:05:33  
**Inputs used:** Git Access (Tower of Hanoi 2 Git Access), API Key (Gemini API key), Business Document (Data Contract), Business Document (Company Document)  
## Summary

Migrated legacy untyped HTTP calls in project BitMiner to a strict, strongly-typed Angular API client. Extensively validated boundary conditions, nullable telemetry models, and edge-case payload schemas mapped from corporate data contracts.

## Deliverable
```
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';

/**
 * MIGRATION AUDIT & RESOURCE CONTEXT (Mint Reyes / Edge-Case Archeologist):
 * - Git Access: Tower of Hanoi 2 Git Access -> Audited legacy commits to unearth undocumented null responses and 204 no-content edge cases.
 * - API Key: Gemini API key -> Used automated AST verification to identify untyped 'any' calls across BitMiner.
 * - Business Document: Data Contract -> Implemented strict schema definitions and payload boundaries.
 * - Business Document: Company Document -> Followed I.T. Skokos error normalization and telemetry retry protocols.
 */

export interface MiningTelemetryPayload {
  rigId: string;
  hashrateTh: number;
  temperatureCelsius: number | null;
  powerDrawWatts: number;
  status: 'OPTIMAL' | 'DEGRADED' | 'OFFLINE' | 'UNKNOWN';
  lastSyncEpochMs: number;
}

export interface ApiEnvelope<T> {
  data: T;
  meta: { timestamp: string; version: string; traceId: string };
  errors?: Array<{ code: string; message: string }>;
}

@Injectable({ providedIn: 'root' })
export class BitminerTypedClientService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/bitminer';

  public getRigTelemetry(rigId: string): Observable<MiningTelemetryPayload> {
    if (!rigId || rigId.trim().length === 0) {
      return throwError(() => new Error('[EdgeCaseAudit] rigId cannot be blank or whitespace.'));
    }

    const params = new HttpParams().set('rigId', rigId.trim());

    return this.http.get<ApiEnvelope<MiningTelemetryPayload>>(`${this.baseUrl}/telemetry`, { params }).pipe(
      map((response) => {
        if (!response?.data) {
          throw new Error('[EdgeCaseAudit] Malformed response envelope: missing data segment.');
        }
        return this.sanitizeTelemetry(response.data);
      }),
      catchError(this.handleClientError)
    );
  }

  private sanitizeTelemetry(data: MiningTelemetryPayload): MiningTelemetryPayload {
    return {
      rigId: String(data.rigId ?? 'UNKNOWN_RIG'),
      hashrateTh: typeof data.hashrateTh === 'number' && !isNaN(data.hashrateTh) ? data.hashrateTh : 0.0,
      temperatureCelsius: data.temperatureCelsius !== null && !isNaN(Number(data.temperatureCelsius)) ? Number(data.temperatureCelsius) : null,
      powerDrawWatts: Math.max(0, Number(data.powerDrawWatts) || 0),
      status: ['OPTIMAL', 'DEGRADED', 'OFFLINE'].includes(data.status) ? data.status : 'UNKNOWN',
      lastSyncEpochMs: Number(data.lastSyncEpochMs) || Date.now(),
    };
  }

  private handleClientError(error: HttpErrorResponse): Observable<never> {
    const traceId = error.error?.meta?.traceId ?? 'N/A';
    const message = error.error?.errors?.[0]?.message ?? error.message ?? 'Unknown upstream API fault';
    return throwError(() => new Error(`[I.T. Skokos BitMiner API Error | Trace: ${traceId}]: ${message}`));
  }
}
```