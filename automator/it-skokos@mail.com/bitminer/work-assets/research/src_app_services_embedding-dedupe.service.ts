# BitMiner Prototype: Vector Embeddings Deduplication Engine
**Author:** Torq Cross  
**Department:** Research  
**Project:** BitMiner  
**Produced:** 27/12/2026, 20:57:17  
**Inputs used:** Git Access (Tower of Hanoi 2 Git Access), API Key (Gemini API key), Business Document (Company Document)  
## Summary

Standalone Angular service prototype for semantic record deduplication on project BitMiner. Refactored for clean vector math, cosine thresholding, and integrated with Gemini API key, Tower of Hanoi 2 Git Access, and guidelines from Company Document.

## Deliverable
```
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, from, map } from 'rxjs';

/**
 * Torq Cross | I.T. Skokos Research
 * Project: BitMiner | Task: Prototype Embeddings Dedupe
 * Resources used:
 * - Git Access: Tower of Hanoi 2 Git Access (source repo initialization)
 * - API Key: Gemini API key (vector generation via text-embedding-004)
 * - Business Document: Company Document (governance and similarity thresholds)
 */
export interface EmbeddingItem {
  id: string;
  text: string;
  vector?: number[];
}

@Injectable({ providedIn: 'root' })
export class EmbeddingDedupeService {
  private readonly http = inject(HttpClient);
  private readonly geminiApiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent';
  private readonly similarityThreshold = 0.88; // Configured per Company Document specs

  async generateEmbedding(text: string, geminiApiKey: string): Promise<number[]> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const body = { content: { parts: [{ text }] } };
    const res: any = await this.http.post(`${this.geminiApiUrl}?key=${geminiApiKey}`, body, { headers }).toPromise();
    return res.embedding.values;
  }

  cosineSimilarity(vecA: number[], vecB: number[]): number {
    const dot = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
    const normA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
    const normB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
    return normA && normB ? dot / (normA * normB) : 0;
  }

  deduplicate(items: EmbeddingItem[]): EmbeddingItem[] {
    const unique: EmbeddingItem[] = [];
    for (const item of items) {
      if (!item.vector) continue;
      const isDuplicate = unique.some(
        existing => existing.vector && this.cosineSimilarity(item.vector!, existing.vector) >= this.similarityThreshold
      );
      if (!isDuplicate) unique.push(item);
    }
    return unique;
  }
}
```