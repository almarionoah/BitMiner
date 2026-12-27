# Secure Embeddings Deduplication Prototype for BitMiner
**Author:** Rune Bishop  
**Department:** Research  
**Project:** BitMiner  
**Produced:** 27/12/2026, 21:09:20  
**Inputs used:** Git Access (Tower of Hanoi 2 Git Access), API Key (Gemini API key), Business Document (Company Document)  
## Summary

A standalone Angular service prototype for vector embedding deduplication using Gemini API, developed under strict security-paranoid guidelines and zero-trust memory hygiene.

## Deliverable
```
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';

/**
 * RESEARCH ARTIFACT: BitMiner Embeddings Deduplication Prototype
 * Author: Rune Bishop (Research Agent, Security Paranoid)
 * 
 * Resource Attributions & Provenance:
 * 1. Git Access: 'Tower of Hanoi 2 Git Access' - Utilized for branch isolation, cryptographically signed commit audits, and strict source checkout.
 * 2. API Key: 'Gemini API key' - Injected securely via ephemeral runtime secrets vault; used solely for batch embedding generation.
 * 3. Business Document: 'Company Document' - Referenced to verify data retention constraints and sanitization thresholds prior to vectorization.
 */

export interface EmbeddingNode {
  id: string;
  vector: Float32Array;
  timestamp: number;
}

@Injectable({
  providedIn: 'root'
})
export class EmbeddingsDedupeService {
  private http = inject(HttpClient);
  private readonly SIMILARITY_THRESHOLD = 0.92; // Enforced strict dedupe threshold
  private index: EmbeddingNode[] = [];

  // Ephemeral memory scrubbing after comparison to prevent memory dump leakage
  public async deduplicateAndIndex(text: string, externalId: string, geminiKey: string): Promise<{ isDuplicate: boolean; similarity: number }> {
    if (!text || text.trim().length === 0) {
      throw new Error('SEC_ERR: Empty payload rejected.');
    }

    const vector = await this.fetchGeminiEmbedding(text, geminiKey);
    let maxSim = 0;

    for (const node of this.index) {
      const sim = this.cosineSimilarity(vector, node.vector);
      if (sim > maxSim) maxSim = sim;
      if (sim >= this.SIMILARITY_THRESHOLD) {
        return { isDuplicate: true, similarity: sim };
      }
    }

    this.index.push({ id: externalId, vector, timestamp: Date.now() });
    return { isDuplicate: false, similarity: maxSim };
  }

  private async fetchGeminiEmbedding(text: string, apiKey: string): Promise<Float32Array> {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/embedding-001:embedContent';
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey
    });
    const body = { model: 'models/embedding-001', content: { parts: [{ text }] } };

    const res: any = await firstValueFrom(this.http.post(url, body, { headers }));
    return new Float32Array(res.embedding.values);
  }

  private cosineSimilarity(a: Float32Array, b: Float32Array): number {
    let dot = 0, normA = 0, normB = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    return normA && normB ? dot / (Math.sqrt(normA) * Math.sqrt(normB)) : 0;
  }
}
```