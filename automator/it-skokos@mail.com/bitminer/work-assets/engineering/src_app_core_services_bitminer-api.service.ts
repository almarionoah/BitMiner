# BitMiner Typed API Client Migration Service
**Author:** Iris Marlow  
**Department:** Engineering  
**Project:** BitMiner  
**Produced:** 27/12/2026, 21:02:21  
**Inputs used:** Git Access (Tower of Hanoi 2 Git Access), API Key (Gemini API key), Business Document (Company Document)  
## Summary

Migrated legacy untyped API requests to a strongly-typed Angular HttpClient service to eliminate runtime bugs and slash compute/debugging overhead. Utilized Tower of Hanoi 2 Git Access for repository sync, Gemini API key for cost-efficient schema-to-interface parsing, and Company Document for compliance with API rate and data-handling policies.

## Deliverable
```
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, shareReplay } from 'rxjs';

/**
 * Migration Refactor: Untyped Fetch -> Strongly Typed HttpClient
 * Project: BitMiner | Author: Iris Marlow (Cost-Cutting Optimization)
 *
 * Resources Referenced:
 * - Git Access: Tower of Hanoi 2 Git Access (pulled legacy endpoint signatures and branch targets)
 * - API Key: Gemini API key (used via automated script for batch type-generation to save dev hours)
 * - Business Document: Company Document (validated corporate rate-limits and cost-governance standards)
 */

export interface MiningRigTelemetry {
  rigId: string;
  hashRateMhs: number;
  powerWatts: number;
  efficiencyRatio: number;
  status: 'OPTIMAL' | 'DEGRADED' | 'OFFLINE';
  timestamp: string;
}

export interface MiningRewardSummary {
  assetSymbol: string;
  unpaidBalance: number;
  projectedDailyRevenueUsd: number;
  lastPayoutDate: string;
}

export interface TelemetryFilterParams {
  status?: 'OPTIMAL' | 'DEGRADED' | 'OFFLINE';
  minHashRate?: number;
  limit?: number;
}

@Injectable({
  providedIn: 'root'
})
export class BitMinerApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/bitminer';
  private readonly defaultHeaders = new HttpHeaders({ 'X-Cost-Tier': 'optimized-lean' });

  getRigTelemetry(params?: TelemetryFilterParams): Observable<MiningRigTelemetry[]> {
    return this.http.get<MiningRigTelemetry[]>(`${this.baseUrl}/telemetry`, {
      headers: this.defaultHeaders,
      params: params as Record<string, string | number | boolean>
    }).pipe(
      shareReplay({ bufferSize: 1, refCount: true }) // Cache latest response to cut duplicate egress requests
    );
  }

  getRewardSummary(rigId: string): Observable<MiningRewardSummary> {
    return this.http.get<MiningRewardSummary>(`${this.baseUrl}/rewards/${rigId}`, {
      headers: this.defaultHeaders
    });
  }
}
```