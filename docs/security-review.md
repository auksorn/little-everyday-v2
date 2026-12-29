# Security review — ของจด v2

Scope: static SPA on GitHub Pages. No backend, no accounts, no analytics, no
third-party network calls. All user data stays in the browser's `localStorage`.

## Checklist

| Area | Status | Evidence |
| --- | --- | --- |
| Secrets in repo | Pass | No `.env*` files, no keys/tokens; `grep` for `http://`/`https://`/`fetch(`/`XMLHttpRequest` in `src/` returns nothing; fonts are bundled from `@fontsource` at build time. |
| Runtime dependencies | Pass | `npm audit --omit=dev` → 0 vulnerabilities. Only `vue`, `pinia`, `@fontsource/*` ship in the bundle (static assets, no scripts from third parties). |
| Dev-only advisories | Accepted risk | `npm audit` reports 7 moderate advisories in build/test tooling (`workbox-build`→`glob`, `vue/test-utils`→`js-beautify`→`minimatch`/`editorconfig`). They are not shipped to users; the suggested fix downgrades `vite-plugin-pwa` to 1.x. Recheck on upgrades. |
| XSS / HTML injection | Pass | No `v-html`, `innerHTML`, `eval`, `new Function`, or `document.write` in `src/` (grep clean). All user text renders through Vue text interpolation / attributes; share text is plain text. |
| Input validation | Pass | Domain sanitizers (`sanitizeShoppingLists`, `sanitizeGoals`, `sanitizeNotes`, `sanitizeSettings`) clamp lengths, numbers, tone/theme enums, dates and IDs on every read; `parseBackup` validates the backup envelope, version, size limits and per-entity limits before `applyData`; `sanitize*` runs again on replace/import. |
| Legacy import | Pass | Reads v1 `khong-jod.*` keys only (`getItem`), never writes or deletes them; values go through the same sanitizers. |
| Backup import of untrusted files | Pass | File is read as text only (`file.text()`), parsed with `JSON.parse` in a guarded path; malformed JSON or wrong shape shows a specific Thai error toast and leaves existing data untouched; input value is cleared so the same file can be re-picked. |
| Storage failure handling | Pass | `writeJson` returns `false` on quota/security errors → `markStorageFailure()` flips the banner; app keeps working in memory. Export still works from memory. |
| CSP / headers | Partial (platform limit) | GitHub Pages does not allow custom response headers. The app makes no network requests, has no inline scripts (Vite emits an external module script and the workbox SW registration uses `registerSW.js`), and `style-src` inline styles come from Vue's `:style` bindings (`theme.preview`, progress width). If moved to a host with header control, add `default-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`. |
| Service worker scope | Pass | Workbox precache only same-origin build assets; no runtime caching of third-party origins (`globPatterns` limited to build output); `navigator.serviceWorker` only registers in production (`vite-plugin-pwa` `devOptions.enabled: false`). |
| Dependencies / lockfile | Pass | `package-lock.json` committed; CI uses `npm ci`. |
| Error messages | Pass | User-facing toasts are fixed Thai strings; no stack traces or raw error objects shown. No `console.*` left in `src/`. |
| Auth / CSRF / rate limiting | Not applicable | No accounts, no cookies, no state-changing network requests. |
| Privacy | Pass | No telemetry, no ads, no external fonts/CDNs; Settings states data stays on device. |

## Notes for future work

- If a CSP meta tag is added, verify workbox (`dist/sw.js`) and the font loading
  still work under it before shipping.
- Re-run `npm audit` after dependency bumps; the 7 dev-only advisories should be
  revisited when `vite-plugin-pwa` ships a 2.x with updated workbox.
