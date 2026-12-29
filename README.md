# ของจด · little everyday v2

สมุดกระเป๋าสำหรับเรื่องเล็ก ๆ ในวัน — **รายการซื้อของ**, **เป้าหมาย/สิ่งที่ต้องทำ** และ **โน้ต**
เป็นเว็บแอปแบบ PWA ที่ติดตั้งบนหน้าจอหลักของมือถือได้ ใช้ได้แม้ไม่มีอินเทอร์เน็ต
และเก็บข้อมูลทุกอย่างไว้ในเครื่องคุณเท่านั้น (ไม่มีบัญชี ไม่มีเซิร์ฟเวอร์ ไม่มีโฆษณา)

- **เวอร์ชันออนไลน์:** https://auksorn.github.io/little-everyday-v2/
- **รุ่นก่อนหน้า (v1):** `../little-everyday/` — ไม่ถูกแก้ไข และ v2 อ่านข้อมูลเดิมของ v1 ได้โดยไม่ลบข้อมูลนั้น

## ฟีเจอร์

| หมวด | สิ่งที่ทำได้ |
| --- | --- |
| หน้าแรก | ทักทายตามเวลา, สรุปของรอหยิบ/งานค้าง/โน้ต, การ์ด "เรื่องถัดไป" ที่มีกำหนดส่ง, ยอดใช้จ่ายเดือนนี้, ทางลัด 3 อย่าง |
| ซื้อของ | สร้างรายการ (ชื่อ/อีโมจิ/สีการ์ด 6 โทน), เพิ่มของ, ติ๊กว่าหยิบแล้ว, จำนวน+ราคาต่อชิ้น, ประเมินยอด/ยอดใช้จริง, ทำเสร็จ/ซื้ออีกครั้ง, ประวัติ, แชร์เป็นข้อความ |
| งานและเป้าหมาย | เป้าหมายพร้อมกำหนดเสร็จ, ขั้นตอนย่อย (ติ๊กได้/กำหนดส่งรายขั้น), แถบความคืบหน้า, ทำสำเร็จ/ทำต่อ, ประวัติ, แชร์, แจ้งเตือน "เรื่องถัดไป" |
| โน้ต | จดโน้ตด่วน (Ctrl/Cmd+Enter), ค้นหา, แก้ไข, ลบ, เวลาสัมพัทธ์ |
| ตั้งค่า | 5 ธีม (ครีม–เซจ, ชมพูบลัช, ดำกลางคืน, ฟ้าใส, ลาเวนเดอร์), สวิตช์ลดการเคลื่อนไหว, ปุ่มติดตั้งบนหน้าจอหลัก (เมื่อเบราว์เซอร์รองรับ), ส่งออก/นำเข้าไฟล์สำรอง `.json`, นำเข้าข้อมูลจาก v1, ล้างข้อมูลทั้งหมด |
| ทั่วทั้งแอป | Undo หลังลบ (รายการ/ของ/เป้าหมาย/ขั้นตอน/โน้ต), แถบเตือนเมื่อบันทึกข้อมูลไม่ได้แต่ยังใช้ต่อได้, คีย์ลัดข้ามไปเนื้อหา, รองรับ screen reader, `prefers-reduced-motion`, ปุ่มขนาด ≥ 44px |

## Stack

- **Vue 3.5** (`<script setup>` + TypeScript strict) · **Vite 8** · **Pinia**
- **PWA:** `vite-plugin-pwa` (Workbox generateSW, precache ทั้งแอป, `autoUpdate`)
- **ฟอนต์:** Mitr (หัวเรื่อง) + IBM Plex Sans Thai (เนื้อหา) แบบ self-host ผ่าน `@fontsource`
- **การทดสอบ:** Vitest + `@vue/test-utils` + jsdom + axe-core (unit/component/a11y) และ Playwright (e2e + ออฟไลน์จริง)
- **Lint:** oxlint · **Typecheck:** vue-tsc
- **ไม่มี backend / ไม่เรียก network ใด ๆ ตอนรัน**

## เริ่มใช้งาน

```bash
npm install
npm run dev        # http://localhost:5173/little-everyday-v2/
```

คำสั่งอื่น:

```bash
npm run build            # vue-tsc --noEmit + vite build → dist/
npm run preview          # เสิร์ฟ dist/ ที่ http://localhost:4173/little-everyday-v2/
npm run typecheck        # vue-tsc --noEmit
npm run lint             # oxlint --deny-warnings src tests scripts
npm test                 # unit + component + axe (125 tests)
npm run test:coverage    # coverage ของ domain/lib/stores (เกณฑ์ 80/80/80/75)
npm run test:e2e         # Playwright (ใช้ Edge ในเครื่อง; CI ใช้ Chromium)
npm run icons            # สร้าง favicon + ไอคอน PWA จาก scripts/generate-icons.mjs
npm run deploy           # build + push dist/ ขึ้น branch gh-pages (GitHub Pages)
```

## ติดตั้งบนมือถือ (PWA)

1. เปิด https://auksorn.github.io/little-everyday-v2/ ในมือถือ
2. **iPhone/iPad (Safari):** แตะปุ่มแชร์ → "เพิ่มไปยังหน้าจอโฮม"
3. **Android (Chrome):** เมนู ⋮ → "ติดตั้งแอป" หรือ "เพิ่มไปยังหน้าจอหลัก"
4. เปิดจากไอคอนได้แบบเต็มจอ (standalone) และใช้งานออฟไลน์ได้หลังเปิดครั้งแรก

ถ้าเบราว์เซอร์ยิง `beforeinstallprompt` ได้ (Chrome/Edge) จะมีปุ่ม "ติดตั้งของจดบนหน้าจอหลัก" ในหน้าตั้งค่าให้กดได้เลย

## ข้อมูลและการสำรอง

- คีย์ใน `localStorage`: `little-everyday-v2.shopping.v1`, `little-everyday-v2.tasks.v1`, `little-everyday-v2.notes.v1`, `little-everyday-v2.settings.v1`
- ข้อมูลอยู่ในเบราว์เซอร์นี้เท่านั้น — เปลี่ยนเครื่อง/ล้างข้อมูลเบราว์เซอร์แล้วหายไป ให้ใช้ **ส่งออกไฟล์สำรอง (.json)** เก็บไว้ก่อน
- **นำเข้าไฟล์สำรอง** แทนที่ข้อมูลปัจจุบันทั้งชุด (ตรวจ schema/ขนาดก่อน แล้ว sanitize ทุกครั้ง)
- **นำเข้าจากของจดเวอร์ชันเดิม (v1)** อ่านคีย์ `khong-jod.*` ของ v1 แบบอ่านอย่างเดียว ไม่แก้/ไม่ลบข้อมูล v1
- **ล้างข้อมูลทั้งหมด** ลบรายการ/เป้าหมาย/โน้ต แต่เก็บธีมและค่าลดการเคลื่อนไหวไว้

## โครงสร้างโปรเจกต์

```
src/
  App.vue                 shell: topbar, bottom nav, banner, route → view
  views/                  Home, Shopping, ShoppingDetail, Tasks, TaskDetail, Notes, Settings
  components/             AppIcon, BaseSheet (dialog/focus trap), ProgressRing, ToastHost
  composables/            useHashRoute (hash router), usePwaInstall
  stores/                 Pinia stores: shopping, tasks, notes, settings, toast, storageStatus
  domain/                 logic บริสุทธิ์: shopping.ts, tasks.ts, notes.ts (+ sanitize)
  lib/                    storage, backup, legacy, themes, date, share, emoji, guards, dom, id
  styles/                 tokens.css (5 ธีม), base.css (คลาสกลาง)
tests/
  unit/                   domain/lib/stores
  component/              app shell, views flows, a11y (axe)
e2e/                      Playwright: flow เต็ม, reload persistence, offline, storage blocked, PWA meta
scripts/                  generate-icons.mjs, capture-evidence.mjs
docs/                     design-direction.md, click-path-audit.md, security-review.md, production-audit.md
.ecc/evidence/            report.json + screenshots ของ rendered finish gate
```

## รายละเอียดที่น่าสนใจ

- **เส้นทาง:** hash routing — `#/home`, `#/shopping`, `#/shopping/<id>`, `#/tasks`, `#/tasks/<id>`, `#/notes`, `#/settings`
- **Undo:** ใช้การคืนเฉพาะรายการที่ลบ (ไม่คืน snapshot ทั้งชุด) เพื่อไม่ให้ย้อนการแก้ไขอื่นที่ทำตามหลัง (ดู `docs/click-path-audit.md`)
- **Offline:** Workbox precache ทุก asset รวมฟอนต์และ manifest; service worker ลงทะเบียนเฉพาะ production (`npm run dev` ไม่รบกวน)
- **ไอคอน:** สร้างจาก `scripts/generate-icons.mjs` (sharp) เป็นใบไม้สีเซจบนการ์ดกระดาษครีม; มี maskable icon สำหรับ Android
- **Deploy:** `npm run deploy` — build แล้ว push `dist/` ขึ้น branch `gh-pages` (`.nojekyll` + `scripts/deploy-pages.mjs`) ซึ่ง GitHub Pages ตั้งเป็น source ไว้; CI workflow อยู่ใน `.github/workflows/ci.yml` (lint, typecheck, unit/component, coverage, Playwright e2e, build) — บนบัญชีนี้ GitHub Actions ติด billing lock จึงปิด workflow ไว้ชั่วคราวและ deploy ผ่าน `npm run deploy` แทน (ดู `docs/production-audit.md`)
- **Base path:** `/little-everyday-v2/` ตั้งที่ `vite.config.ts` (`APP_BASE`) และ `index.html`

## เอกสารที่เกี่ยวข้อง

- [docs/design-direction.md](docs/design-direction.md) — สัญญาการออกแบบ (direction, tokens, states, viewports)
- [docs/click-path-audit.md](docs/click-path-audit.md) — ผลตรวจ click path และบั๊กที่แก้
- [docs/security-review.md](docs/security-review.md) — ผลตรวจความปลอดภัย
- [docs/production-audit.md](docs/production-audit.md) — ความพร้อมก่อน deploy + ผลหลัง deploy
