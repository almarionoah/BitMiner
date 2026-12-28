# Automator deployment — BitMiner

Project type: **vite**  
Build: `.: npx vite build --mode development`  
Developers: Kaelen Thorne, Lyra Van Dyk, Mint Reyes  
Base branch: `main`

## Summary

Kaelen Thorne planned the application architecture and linear-gradient layout with Mine and Convert tabs; Lyra Van Dyk implemented the base64 email and key mining engine, PWA installation features, terminal feed outputs, and the conversion algorithm strictly utilizing [blab], [miner_identity_email], and [app_user_selected_amount]; Mint Reyes reviewed and verified the reactive retry queue, state persistence, responsive styling, and build compatibility.

## Files changed

- `index.html` — Semantic, accessible HTML structure with linear-gradient branding, dedicated Mine and Convert views, reactive data tables, input fields for miner_identity_email and app_user_selected_amount, PWA install prompt button, and live feed terminal.
- `style.css` — Linear-gradient visual theme matching work assets and company guidelines, high-contrast dark cyberpunk styling, glowing borders, custom scrollbars, typography, and responsive grid layout.
- `src/miner.js` — Cryptographic base64 mining module auto-generating valid identity emails in base64, generating random 16-byte base64 keys, and combining them into singular blabs with unique IDs.
- `src/converter.js` — Conversion processing module implementing algorithm that explicitly uses [blab], [miner_identity_email], and [app_user_selected_amount], along with the retry queue requirement from engineering assets.
- `main.js` — Main controller integrating Mine and Convert tabs, mining loop, auto-conversion with exact variables [blab], [miner_identity_email], [app_user_selected_amount], live stream terminal feed, PWA installer, and localStorage persistence.
- `public/manifest.json` — Web app manifest enabling Progressive Web App (PWA) installation functionality requested in the engineering work assets.

## Work assets used

- automator/it-skokos@mail.com/bitminer/work-assets/engineering/add-retry-queue-to-job-runner.md
- automator/it-skokos@mail.com/bitminer/work-assets/engineering/cache-hot-query-path.md
- automator/it-skokos@mail.com/bitminer/work-assets/engineering/develop-an-app-that-looks-and-feels-using-linear.md
- automator/it-skokos@mail.com/bitminer/work-assets/engineering/ensure-conversion-processing-works-and-gives-aut.md
- automator/it-skokos@mail.com/bitminer/work-assets/engineering/ensure-the-conversion-functionality-allows-user-.md
- automator/it-skokos@mail.com/bitminer/work-assets/engineering/migrate-to-typed-api-client.md
- automator/it-skokos@mail.com/bitminer/work-assets/engineering/please-develop-the-application-according-to-the-.md
- automator/it-skokos@mail.com/bitminer/work-assets/engineering/please-develop-the-application-as-stipulated-in-.md
- automator/it-skokos@mail.com/bitminer/work-assets/engineering/refactor-auth-service.md
- automator/it-skokos@mail.com/bitminer/work-assets/engineering/split-monolith-module.md
- automator/it-skokos@mail.com/bitminer/work-assets/engineering/use-existing-application-and-add-a-email-input-f.md
- automator/it-skokos@mail.com/bitminer/work-assets/engineering/use-the-existing-application-and-ensure-conversi.md
- automator/it-skokos@mail.com/bitminer/work-assets/engineering/use-the-following-updated-uploaded-resource-docu.md
- automator/it-skokos@mail.com/bitminer/work-assets/design/accessibility-pass.md
- automator/it-skokos@mail.com/bitminer/work-assets/design/build-component-tokens.md
- automator/it-skokos@mail.com/bitminer/work-assets/design/mobile-nav-overhaul.md
- automator/it-skokos@mail.com/bitminer/work-assets/design/rework-onboarding-flow.md
- automator/it-skokos@mail.com/bitminer/work-assets/design/simplify-dashboard-density.md
- automator/it-skokos@mail.com/bitminer/work-assets/devops/add-blue-green-deploy.md
- automator/it-skokos@mail.com/bitminer/work-assets/devops/autoscale-worker-pool.md
- automator/it-skokos@mail.com/bitminer/work-assets/devops/cut-container-image-size.md
- automator/it-skokos@mail.com/bitminer/work-assets/devops/harden-ci-pipeline.md
- automator/it-skokos@mail.com/bitminer/work-assets/devops/wire-log-tracing.md
- automator/it-skokos@mail.com/bitminer/work-assets/marketing/brief-the-case-study-post.md
- automator/it-skokos@mail.com/bitminer/work-assets/marketing/cut-a-30s-product-demo.md
- automator/it-skokos@mail.com/bitminer/work-assets/marketing/draft-launch-announcement.md
- automator/it-skokos@mail.com/bitminer/work-assets/marketing/schedule-changelog-blast.md
- automator/it-skokos@mail.com/bitminer/work-assets/marketing/spin-up-comparison-landing-page.md
- automator/it-skokos@mail.com/bitminer/work-assets/qa/add-contract-tests.md
- automator/it-skokos@mail.com/bitminer/work-assets/qa/expand-regression-suite.md
- app: Engineering — refactor auth service (Iris Marlow)
- app: Engineering — refactor auth service (Halo Adeyemi)
- app: Engineering — add retry queue to job runner (Iris Marlow)
- app: Engineering — cache hot query path (Lyra Van Dyk)
- app: Engineering — add retry queue to job runner (Torq Hale)
- app: DevOps — autoscale worker pool (Nova Marlow)
