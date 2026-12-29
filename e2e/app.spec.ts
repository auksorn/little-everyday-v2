import { expect, test, type Page } from '@playwright/test'

const ORIGIN = 'http://127.0.0.1:4173'
const BASE = '/little-everyday-v2/'

function trackErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  return errors
}

test('home renders offline-first welcome state without horizontal overflow', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto(BASE)
  await expect(page.locator('.brand-name')).toHaveText('ของจด')
  await expect(page.locator('.welcome')).toContainText('สมุดเล่มนี้ยังว่างอยู่')
  await expect(page.locator('.mobile-nav')).toBeVisible()
  await expect(page.locator('.topnav')).toBeHidden()

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  expect(errors).toEqual([])
})

test('full shopping, task, note and theme flow persists after reload', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto(BASE)

  /* ── shopping ─────────────────────────────────────────────── */
  await page.locator('.mobile-nav a[href="#/shopping"]').click()
  await expect(page.locator('h1.page-title')).toHaveText('รายการซื้อของ')
  await page.getByRole('button', { name: 'รายการใหม่' }).click()
  const listSheet = page.getByRole('dialog')
  await expect(listSheet).toContainText('เพิ่มรายการซื้อของ')
  await expect(listSheet.getByRole('button', { name: 'สร้างรายการ' })).toBeDisabled()
  await listSheet.locator('#list-name').fill('ของกิน')
  await listSheet.getByRole('button', { name: 'สร้างรายการ' }).click()
  await expect(page.locator('h1.detail-title')).toHaveText('ของกิน')

  const itemInput = page.locator('#new-item')
  await itemInput.fill('นมสด')
  await itemInput.press('Enter')
  await expect(page.locator('.item-name')).toHaveText(['นมสด'])
  await itemInput.fill('ไข่ไก่')
  await itemInput.press('Enter')
  await expect(page.locator('.item-name')).toHaveText(['นมสด', 'ไข่ไก่'])

  // Completion stays disabled while items are pending
  const completeBtn = page.locator('.complete-area .btn')
  await expect(completeBtn).toBeDisabled()
  await page.locator('.check-btn').first().click()
  await page.locator('.check-btn[aria-pressed="false"]').first().click()
  await expect(completeBtn).toBeEnabled()
  await completeBtn.click()
  await expect(page.locator('.done-banner')).toContainText('ซื้อครบแล้ว')

  // Reload keeps the completed list and hash route
  await page.reload()
  await expect(page.locator('h1.detail-title')).toHaveText('ของกิน')
  await expect(page.locator('.done-banner')).toContainText('ซื้อครบแล้ว')

  // History toggle on the list page
  await page.locator('.back-link').click()
  await expect(page.locator('h1.page-title')).toHaveText('รายการซื้อของ')
  await page.locator('.history-toggle').click()
  await expect(page.locator('.list-card')).toContainText('ของกิน')

  /* ── tasks ────────────────────────────────────────────────── */
  await page.locator('.mobile-nav a[href="#/tasks"]').click()
  await page.getByRole('button', { name: 'เป้าหมายใหม่' }).click()
  const goalSheet = page.getByRole('dialog')
  await goalSheet.locator('#goal-title').fill('งานบ้าน')
  await goalSheet.getByRole('button', { name: 'สร้างเป้าหมาย' }).click()
  await expect(page.locator('h1.detail-title')).toHaveText('งานบ้าน')

  const todoInput = page.locator('#new-todo')
  await todoInput.fill('ซักผ้า')
  await todoInput.press('Enter')
  await todoInput.fill('ถูบ้าน')
  await todoInput.press('Enter')
  await expect(page.locator('.item-name')).toHaveText(['ซักผ้า', 'ถูบ้าน'])
  await page.locator('.check-btn').first().click()
  await page.locator('.check-btn[aria-pressed="false"]').first().click()
  await page.locator('.complete-area .btn').click()
  await expect(page.locator('.done-banner')).toContainText('ทำครบทุกขั้นตอนแล้ว')
  await page.reload()
  await expect(page.locator('.done-banner')).toContainText('ทำครบทุกขั้นตอนแล้ว')

  /* ── notes ────────────────────────────────────────────────── */
  await page.locator('.mobile-nav a[href="#/notes"]').click()
  await expect(page.getByRole('heading', { name: 'โน้ต', exact: true })).toBeVisible()
  await page.locator('#note-draft').fill('ซื้อนมให้หมา แล้วจดเบอร์ช่างซ่อมไว้')
  await page.getByRole('button', { name: 'เพิ่มโน้ต' }).click()
  await expect(page.locator('.note-text')).toContainText('ซื้อนมให้หมา')
  await page.locator('#note-search').fill('ช่างซ่อม')
  await expect(page.locator('.note-card')).toHaveCount(1)
  await page.locator('#note-search').fill('ไม่มีจริง')
  await expect(page.locator('.empty-title')).toHaveText('ไม่พบโน้ตที่ค้นหา')
  await page.getByRole('button', { name: 'ล้างคำค้นหา' }).first().click()
  await page.reload()
  await expect(page.locator('.note-text')).toContainText('ซื้อนมให้หมา')

  /* ── settings / theme ─────────────────────────────────────── */
  await page.locator('.top-settings').click()
  await expect(page.getByRole('heading', { name: 'ตั้งค่าของจด' })).toBeVisible()
  const nightTheme = page.locator('.theme-option', { hasText: 'ดำกลางคืน' })
  await nightTheme.click()
  await expect(nightTheme).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  const motionSwitch = page.getByRole('switch')
  await motionSwitch.click()
  await expect(motionSwitch).toHaveAttribute('aria-checked', 'true')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  await expect(page.locator('html')).toHaveAttribute('data-reduce-motion', 'true')
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'true')

  expect(errors).toEqual([])
})

test('desktop layout shows the top navigation and stays within the viewport', async ({ page }) => {
  const errors = trackErrors(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(BASE)
  await expect(page.locator('.topnav')).toBeVisible()
  await expect(page.locator('.mobile-nav')).toBeHidden()
  await page.locator('.topnav a[href="#/shopping"]').click()
  await expect(page.locator('h1.page-title')).toHaveText('รายการซื้อของ')
  await expect(page.locator('.topnav a[href="#/shopping"]')).toHaveAttribute(
    'aria-current',
    'page',
  )

  for (const hash of ['#/home', '#/shopping', '#/tasks', '#/notes', '#/settings']) {
    await page.goto(`${BASE}${hash}`)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(overflow, `overflow on ${hash}`).toBeLessThanOrEqual(0)
  }
  expect(errors).toEqual([])
})

test('works offline after the service worker takes control', async ({ page, context }) => {
  const errors = trackErrors(page)
  await page.goto(BASE)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null), {
      timeout: 10_000,
    })
    .toBe(true)

  await context.setOffline(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.locator('.brand-name')).toHaveText('ของจด')

  await page.locator('.mobile-nav a[href="#/notes"]').click()
  await page.locator('#note-draft').fill('เขียนตอนออฟไลน์')
  await page.getByRole('button', { name: 'เพิ่มโน้ต' }).click()
  await expect(page.locator('.note-text')).toContainText('เขียนตอนออฟไลน์')

  await context.setOffline(false)
  expect(errors).toEqual([])
})

test('shows a non-blocking storage warning when localStorage is blocked', async ({
  page,
  context,
}) => {
  await context.addInitScript(() => {
    Storage.prototype.setItem = function blockedSetItem() {
      throw new DOMException('storage blocked', 'QuotaExceededError')
    }
  })
  const errors = trackErrors(page)
  await page.goto(BASE)
  await expect(page.locator('.banner')).toContainText('ปิดการบันทึกข้อมูล')
  await expect(page.locator('.welcome')).toBeVisible()

  // The app still works in-memory for the session.
  await page.locator('.mobile-nav a[href="#/notes"]').click()
  await page.locator('#note-draft').fill('บันทึกชั่วคราว')
  await page.getByRole('button', { name: 'เพิ่มโน้ต' }).click()
  await expect(page.locator('.note-text')).toContainText('บันทึกชั่วคราว')
  await expect(page.locator('.banner')).toBeVisible()
  expect(errors).toEqual([])
})

test('ships installable PWA metadata, icons and an active service worker', async ({
  page,
  request,
}) => {
  await page.goto(BASE)
  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(manifestHref).toBe(`${BASE}manifest.webmanifest`)

  const manifestResponse = await request.get(`${ORIGIN}${BASE}manifest.webmanifest`)
  expect(manifestResponse.ok()).toBe(true)
  const manifest = (await manifestResponse.json()) as {
    name: string
    display: string
    start_url: string
    scope: string
    theme_color: string
    icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>
  }
  expect(manifest.display).toBe('standalone')
  expect(manifest.start_url).toBe(BASE)
  expect(manifest.scope).toBe(BASE)
  expect(manifest.theme_color).toBe('#f3ecdf')
  expect(manifest.icons.map((icon) => icon.sizes)).toEqual(
    expect.arrayContaining(['192x192', '512x512']),
  )
  expect(manifest.icons.some((icon) => icon.purpose === 'maskable')).toBe(true)

  for (const icon of manifest.icons) {
    const response = await request.get(`${ORIGIN}${BASE}${icon.src}`)
    expect(response.ok(), icon.src).toBe(true)
    expect(response.headers()['content-type']).toContain('image/png')
  }

  const appleIcon = await request.get(`${ORIGIN}${BASE}icons/apple-touch-icon.png`)
  expect(appleIcon.ok()).toBe(true)
  const favicon = await request.get(`${ORIGIN}${BASE}favicon.svg`)
  expect(favicon.ok()).toBe(true)

  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const ready = await navigator.serviceWorker.ready
          return ready.active?.state ?? null
        }),
      { timeout: 10_000 },
    )
    .toBe('activated')

  const registration = await page.evaluate(async () => {
    const ready = await navigator.serviceWorker.ready
    return { scope: ready.scope }
  })
  expect(registration.scope).toBe(`${ORIGIN}${BASE}`)
})
