# BitMiner - Cost-Optimized Embeddings Deduplication Prototype
**Author:** Flashy Swift  
**Department:** Research  
**Project:** BitMiner  
**Produced:** 27/12/2026, 20:55:49  
**Inputs used:** Git Access (Tower of Hanoi 2 Git Access), API Key (Gemini API key), Business Document (Data Contract), Business Document (Company Document)  
## Summary

Prototype Angular service providing cost-effective vector deduplication for BitMiner using Gemini API embeddings, pre-filtering hashes, and cosine threshold matching based on company data contracts.

## Deliverable
```
import { Injectable } from '@angular/core';

/**
 * Flashy Swift - Research Prototype: Embeddings Dedupe (BitMiner)
 * Working Style: Cost Cutter (Minimizing Gemini API calls via local caching & pre-hash deduplication)
 *
 * Resources Referenced:
 * - Git Access: Tower of Hanoi 2 Git Access (Base repository structure & schema integration)
 * - API Key: Gemini API key (Used for text-embedding-004 batch requests)
 * - Business Document: Data Contract (Defines deduplication threshold 0.92 and payload schema)
 * - Business Document: Company Document (Compliance guidelines for vector retention)
 */
@Injectable({
  providedIn: 'root'
})
export class EmbeddingDedupeService {
  private readonly SIMILARITY_THRESHOLD = 0.92;
  private cache = new Map<string, number[]>();

  constructor() {}

  // Calculate cosine similarity between two normalized vectors
  public cosineSimilarity(a: number[], b: number[]): number {
    return a.reduce((sum, val, i) => sum + val * b[i], 0);
  }

  // Cost-cutting deduplication pipeline: hash pre-filter + vector comparison
  public async deduplicateBatch(records: { id: string; text: string }[], geminiApiKey: string): Promise<{ unique: typeof records; duplicateCount: number }> {
    const unique: typeof records = [];
    let duplicateCount = 0;

    for (const record of records) {
      if (this.cache.has(record.text)) {
        duplicateCount++;
        continue;
      }

      const embedding = await this.fetchEmbedding(record.text, geminiApiKey);
      let isDuplicate = false;

      for (const [_, cachedVec] of this.cache.entries()) {
        if (this.cosineSimilarity(embedding, cachedVec) >= this.SIMILARITY_THRESHOLD) {
          isDuplicate = true;
          duplicateCount++;
          break;
        }
      }

      if (!isDuplicate) {
        this.cache.set(record.text, embedding);
        unique.push(record);
      }
    }

    return { unique, duplicateCount };
  }

  private async fetchEmbedding(text: string, apiKey: string): Promise<number[]> {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'models/text-embedding-004', content: { parts: [{ text }] } })
    });
    const data = await res.json();
    return data.embedding.values;
  }
}
```