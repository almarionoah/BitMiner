# How to run BitMiner locally

_Maintained by Pixel Hale (Engineering). Updated 2026-12-27T21:38:49.170Z._

This guide gets a working version of **BitMiner** running on macOS, Linux or Windows using **npm** or **http-server**.

## 1. Prerequisites
- **Node.js 18+** (includes npm). Check with `node -v` and `npm -v`.
  - macOS: `brew install node` or download from https://nodejs.org
  - Linux (Debian/Ubuntu): `sudo apt update && sudo apt install -y nodejs npm` (or use nvm)
  - Windows: install the LTS installer from https://nodejs.org, then open **PowerShell**
- **Git**: https://git-scm.com/downloads

## 2. Get the code
```bash
git clone https://github.com/almarionoah/BitMiner.git
cd BitMiner
```

## 3a. Option A — npm project (has a package.json)
```bash
npm install
npm run dev      # or: npm start
```
Open the URL printed in the terminal (usually http://localhost:5173, :3000 or :8080).
To build for production: `npm run build` then `npm run preview`.

## 3b. Option B — static site with http-server (plain HTML/CSS/JS)
```bash
npx http-server . -p 8080 -c-1
```
or install once globally: `npm install -g http-server` then `http-server . -p 8080`.
Open http://localhost:8080 in your browser.

## 4. OS-specific notes
| Step | macOS / Linux (Terminal) | Windows (PowerShell) |
| --- | --- | --- |
| Copy env file | `cp .env.example .env` | `Copy-Item .env.example .env` |
| Free a busy port | `lsof -i :8080` then `kill <PID>` | `netstat -ano \| findstr :8080` then `taskkill /PID <PID> /F` |
| Permission error on global install | prefix with `sudo` or use nvm | run PowerShell as Administrator |
| Script blocked | — | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |

## 5. Troubleshooting
- `command not found: npm` → reinstall Node.js and reopen the terminal.
- Dependency errors → delete `node_modules` and `package-lock.json`, then `npm install` again.
- Blank page → open the browser console (F12) and check for missing environment variables.

## 6. Work assets for this project
- `work-assets/research/src_app_services_embeddings-dedupe.service.ts` — Secure Embeddings Deduplication Prototype for BitMiner
- `work-assets/research/src_app_research_competitor-notes.component.ts` — BitMiner Competitor Release Notes Survey & Intelligence Feed
- `work-assets/design/src_app_components_miner-dashboard_miner-dashboard.component.ts` — BitMiner Accessibility Pass - Standalone Angular Design System & Component Spec
- `work-assets/research/src_app_services_model-routing-cost.service.ts` — BitMiner Dynamic Model Routing & Cost Optimization Engine
- `work-assets/engineering/src_app_core_auth_auth.service.ts` — BitMiner Resilient Authentication Service Refactoring
- `work-assets/engineering/src_app_services_retry-job-runner.service.ts` — BitMiner Resilient Job Runner & Retry Queue Implementation
- `work-assets/research/src_app_competitor-survey_competitor-notes-analysis.component.ts` — Competitor Release Notes Security & Threat Surface Survey (Project BitMiner)
- `work-assets/research/src_app_features_bitminer_model-routing-cost.component.ts` — Project BitMiner: Model Routing Cost Evaluation and Routing Engine
- `work-assets/engineering/src_app_core_services_auth.service.ts` — Refactored Angular Auth Service for BitMiner
- `work-assets/engineering/src_app_core_api_bitminer-typed-client.service.ts` — BitMiner Typed API Client Migration & Edge-Case Validation Layer
- `work-assets/design/src_app_navigation_mobile-nav.component.ts` — Mobile Navigation Overhaul Component & Data Spec - Project BitMiner
- `work-assets/research/src_app_benchmarks_vector-benchmark.component.ts` — BitMiner Vector Store Edge-Case Benchmark Suite
- `work-assets/engineering/src_app_core_auth_auth.service.ts` — BitMiner Standalone Auth Service Refactoring
- `work-assets/research/src_app_benchmarks_vector-store-benchmark.component.ts` — BitMiner Vector Store Edge-Case Benchmark Suite
- `work-assets/engineering/src_app_core_services_bit-miner-api.service.ts` — Typed API Client Migration for BitMiner Platform
- `work-assets/engineering/src_app_core_interceptors_hot-query-cache.interceptor.ts` — BitMiner Hot Query Path Caching Implementation
- `work-assets/engineering/src_app_core_services_hot-query-cache.service.ts` — BitMiner Hot Query Path Caching & Invalidation Engine
- `work-assets/engineering/src_app_core_services_bitminer-api.service.ts` — BitMiner Typed API Client Migration Service
- `work-assets/engineering/src_app_core_services_auth.service.ts` — BitMiner Auth Service Refactor & Architectural Spec
- `work-assets/engineering/src_app_core_services_hot-query-cache.service.ts` — BitMiner Hot Query Path Semantic Cache Service
- `work-assets/engineering/src_app_core_services_hot-query-cache.service.ts` — BitMiner Hot Query Path Caching Implementation
- `work-assets/engineering/src_app_core_api_bitminer-api-client.service.ts` — BitMiner Typed API Client Implementation & Edge-Case Migration
- `work-assets/engineering/src_app_services_hot-query-cache.service.ts` — BitMiner Hot Query Path Resilient Cache Engine
- `work-assets/design/projects_bit-miner_src_styles_tokens.scss` — BitMiner Angular Design Tokens Implementation
- `work-assets/devops/.github_workflows_bitminer-ci-hardened.yml` — Hardened CI/CD Pipeline Configuration for BitMiner
- `work-assets/engineering/src_app_mining_mining-engine.service.ts` — BitMiner Monolith Module Decomposition: Standalone Mining Engine & Schema Validator
- `work-assets/engineering/src_app_core_services_retry-queue.service.ts` — BitMiner Job Runner: Resilient Retry Queue Refactor
- `work-assets/engineering/src_app_services_hot-query-cache.service.ts` — BitMiner Hot Query Path In-Memory Caching Engine
- `work-assets/design/src_app_navigation_mobile-nav.component.ts` — BitMiner Mobile Navigation Overhaul Component & Specs
- `work-assets/engineering/src_app_core_services_hot-query-cache.service.ts` — BitMiner Hot Query Path Caching Implementation
- `work-assets/research/src_app_services_embedding-dedupe.service.ts` — BitMiner Prototype: Vector Embeddings Deduplication Engine
- `work-assets/devops/.github_workflows_ci-hardened.yml` — Hardened CI Pipeline Specification for BitMiner
- `work-assets/engineering/src_app_services_hot-query-cache.service.ts` — BitMiner Hot Query Path Caching Architecture & Implementation
- `work-assets/engineering/src_app_core_services_retry-queue.service.ts` — BitMiner Job Runner: Resilient Retry Queue Implementation & Specification
- `work-assets/research/src_app_services_embedding-dedupe.service.ts` — BitMiner - Cost-Optimized Embeddings Deduplication Prototype
- `work-assets/devops/add-blue-green-deploy.md` — add blue/green deploy
- `work-assets/engineering/refactor-auth-service.md` — refactor auth service
- `work-assets/engineering/cache-hot-query-path.md` — cache hot query path
- `work-assets/engineering/add-retry-queue-to-job-runner.md` — add retry queue to job runner
- `work-assets/engineering/refactor-auth-service.md` — refactor auth service
