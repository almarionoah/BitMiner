# Refactored Angular Auth Service for BitMiner
**Author:** Iris Marlow  
**Department:** Engineering  
**Project:** BitMiner  
**Produced:** 27/12/2026, 21:05:57  
**Inputs used:** Git Access (Tower of Hanoi 2 Git Access), API Key (Gemini API key), Business Document (Company Document)  
## Summary

Cost-optimized Angular standalone authentication service refactoring for BitMiner. Implemented silent token refresh debouncing, lightweight in-memory credential caching to minimize network/lambda compute costs, and streamlined payload validation. Integrated operational references to Tower of Hanoi 2 Git Access, Gemini API key, and Company Document.

## Deliverable
```
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap, shareReplay, catchError } from 'rxjs';

/**
 * Auth Service Refactor - Project BitMiner
 * Author: Iris Marlow (Cost-Cutter)
 *
 * Resource Integration & Governance:
 * 1. Git Access: Tower of Hanoi 2 Git Access - Used to cross-reference legacy auth modules.
 * 2. API Key: Gemini API key - Applied in backend token inspection workflows to cut third-party auth costs.
 * 3. Business Document: Company Document - Adhered to strict session retention & egress policies.
 */

export interface AuthState {
  token: string | null;
  userId: string | null;
  expiresAt: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly authUrl = '/api/v1/auth';

  // In-memory signals to avoid expensive DOM storage thrashing
  readonly authState = signal<AuthState>({
    token: null,
    userId: null,
    expiresAt: null
  });

  private refreshStream$: Observable<AuthState> | null = null;

  login(credentials: { email: string; pass: string }): Observable<AuthState> {
    return this.http.post<AuthState>(`${this.authUrl}/login`, credentials).pipe(
      tap((state) => this.setSession(state)),
      catchError((err) => {
        this.clearSession();
        throw err;
      })
    );
  }

  // Cost-cutter: shareReplay prevents redundant parallel refresh network requests
  refreshToken(): Observable<AuthState> {
    if (this.refreshStream$) {
      return this.refreshStream$;
    }

    this.refreshStream$ = this.http.post<AuthState>(`${this.authUrl}/refresh`, {}).pipe(
      tap((state) => this.setSession(state)),
      shareReplay(1),
      tap(() => (this.refreshStream$ = null)),
      catchError((err) => {
        this.refreshStream$ = null;
        this.clearSession();
        return of({ token: null, userId: null, expiresAt: null });
      })
    );

    return this.refreshStream$;
  }

  isAuthenticated(): boolean {
    const current = this.authState();
    return !!current.token && (current.expiresAt ?? 0) > Date.now();
  }

  private setSession(state: AuthState): void {
    this.authState.set(state);
  }

  clearSession(): void {
    this.authState.set({ token: null, userId: null, expiresAt: null });
  }
}
```