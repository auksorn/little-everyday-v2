// Captures rendered screenshots for the design finish gate into .ecc/evidence/.
// Usage: start `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`, then
//        node scripts/capture-evidence.mjs
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, '.ecc', 'evidence')
const BASE = 'http://127.0.0.1:4173/little-everyday-v2/'

const day = (offset) => {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + offset)
  return date
}
const iso = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const ts = (offsetDays, hours = 0) => day(offsetDays).getTime() - hours * 3600_000

function buildSeed(settings) {
  const now = Date.now()
  const shopping = [
    {
      id: 'list-grocery',
      name: 'ของกินประจำสัปดาห์',
      emoji: '🛒',
      tone: 'sage',
      createdAt: ts(-2),
      completedAt: null,
      items: [
        { id: 'i1', name: 'นมสด', emoji: '🥛', picked: false, qty: 2, unitPrice: 12.5, createdAt: now, pickedAt: null },
        { id: 'i2', name: 'ไข่ไก่ 10 ฟอง', emoji: '🥚', picked: false, qty: 1, unitPrice: 45, createdAt: now, pickedAt: null },
        { id: 'i3', name: 'มะเขือเทศ', emoji: '🍅', picked: true, qty: 3, unitPrice: 8, createdAt: now, pickedAt: now },
        { id: 'i4', name: 'ขนมปังโฮลวีต', emoji: '🍞', picked: false, qty: 1, unitPrice: 32, createdAt: now, pickedAt: null },
        { id: 'i5', name: 'น้ำดื่ม', emoji: '💧', picked: true, qty: 1, unitPrice: 0, createdAt: now, pickedAt: now },
      ],
    },
    {
      id: 'list-home',
      name: 'ของใช้ในบ้าน',
      emoji: '🧺',
      tone: 'sky',
      createdAt: ts(-1),
      completedAt: null,
      items: [
        { id: 'i6', name: 'สบู่เหลว', emoji: '🧴', picked: false, qty: 1, unitPrice: 89, createdAt: now, pickedAt: null },
        { id: 'i7', name: 'ยาสีฟัน', emoji: '🪥', picked: true, qty: 2, unitPrice: 39, createdAt: now, pickedAt: now },
      ],
    },
    {
      id: 'list-gift',
      name: 'ของฝากวันเกิด',
      emoji: '🎁',
      tone: 'butter',
      createdAt: ts(-4),
      completedAt: ts(-1),
      items: [
        { id: 'i8', name: 'เทียนหอม', emoji: '🕯️', picked: true, qty: 1, unitPrice: 180, createdAt: now, pickedAt: now },
        { id: 'i9', name: 'การ์ดอวยพร', emoji: '💌', picked: true, qty: 1, unitPrice: 35, createdAt: now, pickedAt: now },
      ],
    },
  ]

  const tasks = [
    {
      id: 'goal-home',
      title: 'งานบ้านสัปดาห์นี้',
      emoji: '🧹',
      createdAt: ts(-3),
      completedAt: null,
      dueDate: iso(day(3)),
      todos: [
        { id: 't1', text: 'ซักผ้าสี', done: false, createdAt: now, doneAt: null, dueDate: iso(day(0)) },
        { id: 't2', text: 'ถูบ้านชั้นล่าง', done: false, createdAt: now, doneAt: null, dueDate: iso(day(2)) },
        { id: 't3', text: 'ทิ้งขยะรีไซเคิล', done: true, createdAt: now, doneAt: now, dueDate: null },
        { id: 't4', text: 'ล้างห้องน้ำ', done: false, createdAt: now, doneAt: null, dueDate: iso(day(-1)) },
      ],
    },
    {
      id: 'goal-fitness',
      title: 'ออกกำลังกายสัปดาห์ละ 3 ครั้ง',
      emoji: '🏃',
      createdAt: ts(-6),
      completedAt: null,
      dueDate: null,
      todos: [
        { id: 't5', text: 'วิ่ง 20 นาที', done: true, createdAt: now, doneAt: now, dueDate: null },
        { id: 't6', text: 'เดินเร็ว 30 นาที', done: false, createdAt: now, doneAt: null, dueDate: iso(day(1)) },
      ],
    },
    {
      id: 'goal-read',
      title: 'อ่านหนังสือเล่มนี้ให้จบ',
      emoji: '📚',
      createdAt: ts(-10),
      completedAt: ts(-2),
      dueDate: null,
      todos: [
        { id: 't7', text: 'อ่านบทที่ 1–3', done: true, createdAt: now, doneAt: now, dueDate: null },
        { id: 't8', text: 'อ่านบทที่ 4–5', done: true, createdAt: now, doneAt: now, dueDate: null },
      ],
    },
  ]

  const notes = [
    {
      id: 'n1',
      text: 'ซื้อนมให้หมา แล้วอย่าลืมจดเบอร์ช่างซ่อมแอร์ไว้ด้วย',
      createdAt: ts(0, 1),
      updatedAt: ts(0, 1),
    },
    {
      id: 'n2',
      text: 'ไอเดียของขวัญวันเกิดแม่: ต้นไม้เล็ก ๆ กระถางเซรามิก หรือหนังสือทำอาหารไทย\nลองถามพี่สาวว่าอยากร่วมด้วยไหม',
      createdAt: ts(0, 3),
      updatedAt: ts(0, 3),
    },
    {
      id: 'n3',
      text: 'รหัส WiFi บ้านใหม่: littlehome-2026\n(password อยู่หลังกล่อง-router)',
      createdAt: ts(-1),
      updatedAt: ts(-1),
    },
    {
      id: 'n4',
      text: 'ความคิดดี ๆ มักมาตอนอาบน้ำ — วันนี้คิดได้ว่าอยากลองทำสวนผักบนระเบียง',
      createdAt: ts(-3),
      updatedAt: ts(-3),
    },
  ]

  return { shopping, tasks, notes, settings }
}

const SELECTORS = {
  shopping: 'little-everyday-v2.shopping.v1',
  tasks: 'little-everyday-v2.tasks.v1',
  notes: 'little-everyday-v2.notes.v1',
  settings: 'little-everyday-v2.settings.v1',
}

async function makeContext(browser, { width, height, deviceScaleFactor, seed, blockedStorage }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor,
    hasTouch: width < 600,
    isMobile: width < 600,
    locale: 'th-TH',
    timezoneId: 'Asia/Bangkok',
    colorScheme: 'light',
  })
  if (blockedStorage) {
    await context.addInitScript(() => {
      Storage.prototype.setItem = function blockedSetItem() {
        throw new DOMException('storage blocked', 'QuotaExceededError')
      }
    })
  } else if (seed) {
    await context.addInitScript(
      ({ data, selectors }) => {
        if (!sessionStorage.getItem('__seeded__')) {
          localStorage.setItem(selectors.shopping, JSON.stringify(data.shopping))
          localStorage.setItem(selectors.tasks, JSON.stringify(data.tasks))
          localStorage.setItem(selectors.notes, JSON.stringify(data.notes))
          localStorage.setItem(selectors.settings, JSON.stringify(data.settings))
          sessionStorage.setItem('__seeded__', '1')
        }
      },
      { data: seed, selectors: SELECTORS },
    )
  }
  return context
}

async function open(page, hash = '') {
  // Always start from a fresh document so transient UI (toasts, open sheets) resets.
  if (page.url() !== 'about:blank') {
    await page.goto('about:blank')
  }
  await page.goto(`${BASE}${hash}`, { waitUntil: 'load' })
  await page.waitForSelector('.brand-name')
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(450)
}

async function shoot(page, name) {
  const file = path.join(outDir, name)
  await page.screenshot({ path: file })
  console.log(`  ✓ ${name}`)
}

await mkdir(outDir, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', headless: true })

const creamSeed = buildSeed({ theme: 'cream', reduceMotion: false })
const nightSeed = buildSeed({ theme: 'night', reduceMotion: false })

/* ── mobile 390×844 ─────────────────────────────────────────────── */

{
  const context = await makeContext(browser, { width: 390, height: 844, deviceScaleFactor: 2 })
  const page = await context.newPage()
  await open(page)
  await shoot(page, 'mobile-home-empty.png')
  await context.close()
}

{
  const context = await makeContext(browser, {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    seed: creamSeed,
  })
  const page = await context.newPage()

  await open(page)
  await shoot(page, 'mobile-home-populated.png')

  await open(page, '#/shopping')
  await shoot(page, 'mobile-shopping-list.png')
  await page.locator('.history-toggle').click()
  await page.waitForTimeout(250)
  await shoot(page, 'mobile-shopping-list-history.png')

  await page.getByRole('button', { name: 'รายการใหม่' }).click()
  await page.waitForTimeout(350)
  await page.locator('#list-name').fill('ของใช้เข้าบ้าน')
  await page.locator('[aria-label="ไอคอน 🧴"]').click()
  await page.locator('.tone-option.tone-sky').click()
  await page.waitForTimeout(200)
  await shoot(page, 'mobile-shopping-sheet.png')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(250)

  await open(page, '#/shopping/list-grocery')
  await shoot(page, 'mobile-shopping-detail.png')
  await page.locator('.item-action.danger').first().click()
  await page.waitForTimeout(300)
  await shoot(page, 'mobile-shopping-undo-toast.png')

  await open(page, '#/tasks')
  await shoot(page, 'mobile-tasks.png')
  await page.locator('.history-toggle').click()
  await page.waitForTimeout(250)
  await shoot(page, 'mobile-tasks-history.png')

  await open(page, '#/tasks/goal-home')
  await shoot(page, 'mobile-task-detail.png')

  await open(page, '#/notes')
  await shoot(page, 'mobile-notes.png')
  await page.locator('#note-search').fill('ช่างซ่อม')
  await page.waitForTimeout(200)
  await shoot(page, 'mobile-notes-search.png')

  await open(page, '#/settings')
  await shoot(page, 'mobile-settings.png')
  await page.locator('[data-testid="backup-file"]').setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('not json'),
  })
  await page.waitForTimeout(300)
  await shoot(page, 'mobile-settings-error-toast.png')

  await open(page, '#/settings')
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(300)
  await shoot(page, 'mobile-settings-bottom.png')

  await context.close()
}

{
  const context = await makeContext(browser, {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    seed: nightSeed,
  })
  const page = await context.newPage()
  await open(page, '#/home')
  await shoot(page, 'mobile-home-night.png')
  await open(page, '#/shopping/list-grocery')
  await shoot(page, 'mobile-shopping-detail-night.png')
  await open(page, '#/settings')
  await shoot(page, 'mobile-settings-night.png')
  await context.close()
}

{
  const context = await makeContext(browser, {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    blockedStorage: true,
  })
  const page = await context.newPage()
  await open(page)
  await shoot(page, 'mobile-storage-banner.png')
  await context.close()
}

/* ── desktop 1440×900 ───────────────────────────────────────────── */

{
  const context = await makeContext(browser, {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    seed: creamSeed,
  })
  const page = await context.newPage()

  await open(page)
  await shoot(page, 'desktop-home-populated.png')

  await open(page, '#/shopping')
  await shoot(page, 'desktop-shopping-list.png')
  await page.getByRole('button', { name: 'รายการใหม่' }).click()
  await page.waitForTimeout(350)
  await page.locator('#list-name').fill('ของใช้เข้าบ้าน')
  await page.waitForTimeout(200)
  await shoot(page, 'desktop-shopping-sheet.png')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(250)

  await open(page, '#/shopping/list-grocery')
  await shoot(page, 'desktop-shopping-detail.png')

  await open(page, '#/tasks')
  await shoot(page, 'desktop-tasks.png')
  await open(page, '#/tasks/goal-home')
  await shoot(page, 'desktop-task-detail.png')
  await open(page, '#/notes')
  await shoot(page, 'desktop-notes.png')

  await open(page, '#/settings')
  await page.evaluate(() => window.scrollTo(0, 420))
  await page.waitForTimeout(300)
  await shoot(page, 'desktop-settings.png')
  await context.close()
}

{
  const context = await makeContext(browser, {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    seed: nightSeed,
  })
  const page = await context.newPage()
  await open(page, '#/home')
  await shoot(page, 'desktop-home-night.png')
  await open(page, '#/shopping/list-grocery')
  await shoot(page, 'desktop-shopping-detail-night.png')
  await context.close()
}

{
  const context = await makeContext(browser, {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
  })
  const page = await context.newPage()
  await open(page)
  await shoot(page, 'desktop-home-empty.png')
  await context.close()
}

await browser.close()
console.log('Evidence capture complete.')
