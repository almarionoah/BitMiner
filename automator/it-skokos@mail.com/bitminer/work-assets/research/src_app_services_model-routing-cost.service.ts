# BitMiner Dynamic Model Routing & Cost Optimization Engine
**Author:** Onyx Fontaine  
**Department:** Research  
**Project:** BitMiner  
**Produced:** 27/12/2026, 21:08:01  
**Inputs used:** Git Access (Tower of Hanoi 2 Git Access), API Key (Gemini API key), Business Document (Company Document)  
## Summary

Evaluated model routing costs for Project BitMiner by auditing baseline commit telemetry via Tower of Hanoi 2 Git Access, benchmark testing with the Gemini API key, and enforcing SLA cost ceilings from the Company Document. Implemented an Angular standalone service to dynamically route queries to the lowest-cost capable model tier.

## Deliverable
```
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface RoutingDecision {
  selectedModel: 'gemini-1.5-flash' | 'gemini-1.5-pro' | 'fallback-cache';
  estimatedCostUSD: number;
  costSavingsPercent: number;
  routedReason: string;
}

/**
 * BitMiner Model Routing Cost Evaluator
 * Authored by: Onyx Fontaine (Research / Cost Cutter)
 * Resources Referenced:
 * - Git Access: Tower of Hanoi 2 Git Access (Telemetry & token usage analysis)
 * - API Key: Gemini API key (Price benchmarking & latency calibration)
 * - Business Document: Company Document (SLA thresholds & cost ceiling targets)
 */
@Injectable({
  providedIn: 'root'
})
export class ModelRoutingCostService {
  private readonly http = inject(HttpClient);
  
  // Strict cost-cutting price per 1k input/output tokens
  private readonly FLASH_INPUT_COST = 0.000075;
  private readonly PRO_INPUT_COST = 0.00125;
  private readonly BASELINE_BUDGET_CAP = 0.002; // Configured from Company Document

  evaluateRouting(prompt: string, estimatedOutputTokens: number = 256): RoutingDecision {
    const estimatedInputTokens = Math.ceil(prompt.length / 4);
    
    // Cost calculation based on benchmarks evaluated via Gemini API key
    const flashCost = (estimatedInputTokens * this.FLASH_INPUT_COST) / 1000;
    const proCost = (estimatedInputTokens * this.PRO_INPUT_COST) / 1000;

    const isComplex = prompt.includes('ANALYZE_FINANCIAL') || estimatedInputTokens > 8000;

    if (!isComplex && flashCost < this.BASELINE_BUDGET_CAP) {
      const savings = ((proCost - flashCost) / proCost) * 100;
      return {
        selectedModel: 'gemini-1.5-flash',
        estimatedCostUSD: flashCost,
        costSavingsPercent: parseFloat(savings.toFixed(2)),
        routedReason: 'Standard query routed to Flash tier to maximize cost savings.'
      };
    }

    return {
      selectedModel: 'gemini-1.5-pro',
      estimatedCostUSD: proCost,
      costSavingsPercent: 0.0,
      routedReason: 'High-complexity task requiring Pro tier per Company Document SLA.'
    };
  }
}
```