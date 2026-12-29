# Design Direction — ของจด v2 (little everyday v2)

Written before implementation, per ECC `frontend-design-direction`.

## Direction

| Field | Decision |
| --- | --- |
| Purpose | A pocket daily companion installed on the phone home screen: capture shopping items, small to-dos and quick notes, and finish them in seconds — completely offline, no account, no backend. |
| Audience | Thai-speaking mobile user, one-handed use, repeated daily; needs to scan "what's left" at a glance and add something in one thumb reach. |
| Tone | **Pocket paper notebook** — calm, warm, tactile stationery. Editorial Thai typography instead of dashboard chrome. |
| Memorable detail | Paper-slip cards with a washi-tape accent and a hand-drawn underline under the hero phrase; oversized Thai numerals and tabular-nums money counters. |
| Primary action | Home tiles lead straight into a tool; each tool has one obvious add action above the fold. |
| Hierarchy | Date + greeting → hero phrase → three tool tiles with live counts → privacy footer. Detail screens: back bar → title/progress → add form → list → sticky summary/dock. |
| Constraints | Vue 3.5 + TypeScript + Vite + Pinia + `vite-plugin-pwa`; GitHub Pages base `/little-everyday-v2/`; WCAG 2.2 AA; 44px touch targets; mobile-first 390×844 primary, desktop 1440×900 centered column; respects `prefers-reduced-motion` and in-app reduced-motion toggle; zero network calls at runtime. |

## Palette & typography

- Default theme "ครีม–เซจ": paper `#f3ecdf`, card `#fffaf0`, ink `#242b22`, sage `#3f6f54`, terracotta `#c4653f`, mustard `#d9a441`, denim `#4f6f8f`, rose `#b05768`. Multi-hue accents prevent a one-note palette.
- Four more themes: ชมพูบลัช (blush), ดำกลางคืน (night), ฟ้าใส (sky), ลาเวนเดอร์ (lavender) — each defines the same semantic tokens, including `theme-color`.
- Display: **Mitr** (500/600). Body: **IBM Plex Sans Thai** (400/500/600). Both bundled locally via `@fontsource` so the app works offline.
- No gradients-as-decoration, no purple hero blobs, no card-inside-card nesting.

## Reference observations

- Local reference: `little-everyday/` (v1) established Thai-first microcopy, warm cream + sage palette, bottom sheets, sticky summary bars and undo toasts. v2 keeps the brand warmth and privacy promise but departs with a stronger editorial voice, paper textures, bolder display type and a home-screen-first PWA setup.
- Platform reference: installed PWA on iOS/Android needs standalone display, opaque maskable icon, safe-area padding, 44px hit areas, no input font-size below 16px (prevents iOS zoom), and offline launch.

## Content states contract

| State | Trigger | Visible feedback | Safe next action |
| --- | --- | --- | --- |
| Loading | Does not apply: all data is synchronous `localStorage`; no network requests or lazy routes. | n/a | n/a |
| Empty | No active shopping lists, goals or notes. | Friendly empty panel explaining what will appear here. | Primary "add" button / CTA opens the creator sheet. |
| Error | Invalid backup file, failed import, or storage write failure. | Specific Thai message (toast for import errors; persistent banner when storage is unavailable). | Keep current data untouched; offer retry/export; dismiss banner. |
| Partial | A list has some picked items; a goal has some done todos. | Progress ring/bar + "เหลือ N / หยิบแล้ว N" counters; separate sections. | Continue adding/toggling; complete only when everything is done. |
| Success | Item added, list/goal completed, backup exported. | Item appears immediately; toast (with undo for deletes); celebration sheet on completion; completed items move to history. | Undo, restore from history, or start a new one. |
| Permission | Browser blocks `localStorage` writes (private mode / storage disabled). | Persistent banner: data will not be saved this session. | App remains usable in memory; user can allow site storage and retry. |

## Target viewports

- `390x844` (iPhone 14/15 logical — primary home-screen target)
- `1440x900` (desktop browser)

## Evidence plan

- Rendered screenshots for both viewports stored under `.ecc/evidence/` and recorded in `.ecc/evidence/report.json`, validated with the bundled `frontend-design-direction/scripts/check-evidence.js`.
- Automated checks: Vitest unit + component tests (including axe-core checks), `vue-tsc`, oxlint, production build, Playwright E2E against the built preview including offline reload and storage-blocked banner.
