# Production audit — ของจด · little everyday v2

Date: 2026-12-29 · Release commit: `1d53c4f` (branch `main`) ·
Live: https://auksorn.github.io/little-everyday-v2/

## Readiness score: 92 / 100

Static, account-free PWA with no backend. Every quality gate was run locally
against the release commit; the live deployment was verified in a real browser.

| Area | Weight | Result | Evidence |
| --- | --- | --- | --- |
| Build & type safety | 15 | 15 | `npm run typecheck` clean; `npm run build` → `dist/` (PWA precache 21 entries, ~337 KiB) |
| Tests | 15 | 15 | 125 unit/component/a11y tests in 16 files pass; coverage 96.1% stmts / 86.1% branch / 97.0% funcs / 98.7% lines (thresholds 80/80/80/75) |
| End-to-end | 15 | 15 | 6 Playwright tests pass (full flow + reload persistence, desktop layout, offline reload after SW ready, storage-blocked banner, PWA manifest/SW/icons) |
| Accessibility | 10 | 9 | axe checks on every view (0 violations in jsdom, colour-contrast disabled there because jsdom has no layout); skip link, dialogs with focus trap + Escape, 44px targets, `aria-live` form feedback, `prefers-reduced-motion`; real-device screen-reader pass not performed (−1) |
| PWA / offline | 10 | 10 | Live manifest `standalone`, `start_url`/`scope` `/little-everyday-v2/`, 192/512 + maskable icons, service worker active on live origin, offline reload e2e passes |
| Performance & UX | 10 | 9 | Single small bundle, self-hosted fonts, no network calls at runtime; 5 themes, instant local persistence. No Lighthouse field/lab run recorded (−1) |
| Security & privacy | 10 | 9 | `docs/security-review.md`: no secrets, no `v-html`/`eval`, sanitised imports, read-only v1 import, 0 runtime dependency vulnerabilities. No custom CSP/security headers possible on GitHub Pages; 7 moderate dev-only advisories in build/test tooling, accepted (−1) |
| Error handling & resilience | 5 | 5 | Storage failures show a non-blocking Thai banner and keep working in memory; invalid backup leaves data untouched; share/install failures toast; granular undo no longer discards later edits |
| Deployment | 5 | 3 | Live over HTTPS, Pages build successful, HTTP 200 for page/manifest/SW/icons. GitHub Actions on this account is blocked by a billing lock, so the workflow pipeline is disabled and deployment runs through `npm run deploy` (build + push `gh-pages`). Manual step remains (−2) |
| Documentation & design gate | 5 | 5 | README, design contract, `frontend-design-direction` evidence record passes `check-evidence.js` with 30 rendered screenshots, click-path audit and security review |

Total: **92 / 100**

## Deployment verification (live URL)

Checked against `https://auksorn.github.io/little-everyday-v2/` in headless Edge:

- `GET /` → 200; title `ของจด — สมุดเรื่องเล็ก ๆ ในวัน`; page renders with no console/page errors
- `GET /manifest.webmanifest`, `/sw.js`, `/favicon.svg`, `/icons/icon-192.png`, `/icons/icon-512.png`, `/icons/icon-maskable-512.png`, `/icons/apple-touch-icon.png` → all 200
- Manifest: `display: "standalone"`, `start_url: "/little-everyday-v2/"`, `scope: "/little-everyday-v2/"`, icons 192/512 `any` + 512 `maskable`
- Service worker registered and active at scope `https://auksorn.github.io/little-everyday-v2/`
- Mobile viewport 390×844: no horizontal overflow (`scrollWidth - clientWidth = 0`)
- Created a shopping list + item, reloaded: list title and item persisted
- Pages: `build_type: legacy`, source `gh-pages /`, `pages build and deployment` run succeeded

Not verified live on physical iOS/Android hardware or with a real offline toggle
on a phone; local Playwright offline test covers the same service-worker path.

## How deployment works

- `npm run deploy` (`scripts/deploy-pages.mjs`) runs `npm run build`, copies
  `dist/` + `.nojekyll` into a temporary repo, commits, and force-pushes to
  `origin/gh-pages`. GitHub Pages serves that branch at the live URL.
- `.github/workflows/ci.yml` defines the full verify pipeline (lint, typecheck,
  tests, coverage, Playwright, build) for accounts where Actions is available.
  On the current account every workflow job fails before starting with
  *"The job was not started because your account is locked due to a billing
  issue"*, so the workflow was disabled and Pages was switched from workflow
  builds to the `gh-pages` branch. Re-enable it when billing is resolved.
- Rollback: check out a previous app commit on `main` and run `npm run deploy`
  again (the branch is rebuilt from `dist/` each time).

## Residual risks / follow-ups

1. **Data lives only in `localStorage`** — clearing site data or switching phones
   loses it unless the user exports a backup. The Settings screen offers
   export/import and says data stays on the device. No cloud sync by design.
2. **No custom security headers on GitHub Pages** — if the app moves to a host
   with header control, apply the CSP listed in `docs/security-review.md`.
3. **Dev-only npm advisories** — 7 moderate advisories in `workbox-build`/`glob`
   and `@vue/test-utils`/`js-beautify`/`minimatch`; runtime dependencies are
   clean (`npm audit --omit=dev` → 0). Revisit on dependency upgrades.
4. **Manual deployment while Actions is locked** — remember to run
   `npm run deploy` after changes to `main` until CI is re-enabled.
5. **Accessibility evidence is automated** — axe + keyboard/focus unit tests
   pass, but a real VoiceOver/TalkBack pass on a phone is still recommended.
