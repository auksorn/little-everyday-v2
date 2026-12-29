<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import BaseSheet from '../components/BaseSheet.vue'
import { usePwaInstall } from '../composables/usePwaInstall'
import { createBackup, parseBackup, serializeBackup, type AppData } from '../lib/backup'
import { toDateInputValue } from '../lib/date'
import {
  importLegacyV1,
  type LegacyImport,
  type LegacyKeyReader,
} from '../lib/legacy'
import { getStorage } from '../lib/storage'
import { THEMES } from '../lib/themes'
import type { ThemeId } from '../types'
import { useNotesStore } from '../stores/notes'
import { useSettingsStore } from '../stores/settings'
import { useShoppingStore } from '../stores/shopping'
import { useTasksStore } from '../stores/tasks'
import { useToastStore } from '../stores/toast'

const settings = useSettingsStore()
const shopping = useShoppingStore()
const tasks = useTasksStore()
const notes = useNotesStore()
const toast = useToastStore()
const { canInstall, installed, install } = usePwaInstall()

/* ── appearance ──────────────────────────────────────────────────── */

function chooseTheme(id: ThemeId): void {
  if (settings.settings.theme === id) return
  settings.setTheme(id)
}

function toggleReduceMotion(): void {
  settings.setReduceMotion(!settings.settings.reduceMotion)
}

/* ── install ─────────────────────────────────────────────────────── */

async function installApp(): Promise<void> {
  const outcome = await install()
  if (outcome === 'accepted') {
    toast.show('ติดตั้งของจดบนหน้าจอหลักแล้ว', { tone: 'success' })
  } else if (outcome === 'dismissed') {
    toast.show('ไว้ค่อยติดตั้งทีหลังก็ได้นะ')
  } else {
    toast.show('เบราว์เซอร์นี้ยังไม่รองรับการติดตั้งอัตโนมัติ', { tone: 'neutral' })
  }
}

/* ── backup export / import ──────────────────────────────────────── */

function currentData(): AppData {
  return {
    shopping: shopping.lists,
    tasks: tasks.goals,
    notes: notes.notes,
    settings: settings.settings,
  }
}

function applyData(data: AppData): void {
  shopping.replaceAll(data.shopping)
  tasks.replaceAll(data.tasks)
  notes.replaceAll(data.notes)
  settings.replaceSettings(data.settings)
}

function exportBackup(): void {
  try {
    const backup = createBackup(currentData())
    const text = serializeBackup(backup)
    const filename = `khong-jod-v2-backup-${toDateInputValue(new Date())}.json`
    const blob = new Blob([text], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
    toast.show('ส่งออกไฟล์สำรองแล้ว', { tone: 'success' })
  } catch {
    toast.show('ส่งออกไฟล์สำรองไม่สำเร็จ', { tone: 'error' })
  }
}

const fileInput = ref<HTMLInputElement | null>(null)

function pickBackupFile(): void {
  fileInput.value?.click()
}

async function onFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  let text: string
  try {
    text = await file.text()
  } catch {
    toast.show('อ่านไฟล์สำรองไม่สำเร็จ', { tone: 'error' })
    return
  }

  const result = parseBackup(text, Date.now())
  if (!result.ok) {
    toast.show(result.error, { tone: 'error', duration: 6000 })
    return
  }

  applyData(result.value)
  toast.show(
    `นำเข้าข้อมูลแล้ว · ซื้อของ ${result.value.shopping.length} · เป้าหมาย ${result.value.tasks.length} · โน้ต ${result.value.notes.length}`,
    { tone: 'success', duration: 5000 },
  )
}

/* ── legacy v1 import ────────────────────────────────────────────── */

function readLegacyValue(key: string): unknown {
  const storage = getStorage()
  if (!storage) return null
  try {
    const raw = storage.getItem(key)
    return raw === null ? null : (JSON.parse(raw) as unknown)
  } catch {
    return null
  }
}

const legacyReader: LegacyKeyReader = readLegacyValue
const legacy = ref<LegacyImport>(importLegacyV1(legacyReader))
const legacyDialogOpen = ref(false)
const pendingLegacy = ref<LegacyImport | null>(null)

function openLegacyImport(): void {
  const fresh = importLegacyV1(legacyReader)
  legacy.value = fresh
  if (!fresh.hasData) {
    toast.show('ไม่พบข้อมูลจากของจดเวอร์ชันเดิมในเครื่องนี้', { tone: 'neutral' })
    return
  }
  pendingLegacy.value = fresh
  legacyDialogOpen.value = true
}

function confirmLegacyImport(): void {
  const incoming = pendingLegacy.value
  if (!incoming) return
  applyData({
    shopping: incoming.shopping,
    tasks: incoming.tasks,
    notes: incoming.notes,
    settings: incoming.settings,
  })
  legacyDialogOpen.value = false
  pendingLegacy.value = null
  toast.show('นำเข้าข้อมูลจากเวอร์ชันเดิมแล้ว', { tone: 'success' })
}

/* ── reset ───────────────────────────────────────────────────────── */

const resetOpen = ref(false)

function confirmReset(): void {
  shopping.replaceAll([])
  tasks.replaceAll([])
  notes.replaceAll([])
  resetOpen.value = false
  toast.show('ล้างข้อมูลทั้งหมดแล้ว', { tone: 'success' })
}

const dataSummary = computed(
  () =>
    `รายการซื้อของ ${shopping.lists.length} · เป้าหมาย ${tasks.goals.length} · โน้ต ${notes.notes.length}`,
)
</script>

<template>
  <div class="page settings-page">
    <header class="page-head">
      <div class="page-head-text">
        <p class="eyebrow"><AppIcon name="settings" :size="15" /> ตั้งค่า</p>
        <h1 class="page-title">ตั้งค่าของจด</h1>
        <p class="page-sub">
          ปรับหน้าตาสมุดให้เข้ากับคุณ และดูแลข้อมูลที่เก็บอยู่ในเครื่องนี้
        </p>
      </div>
    </header>

    <section class="settings-card card" aria-labelledby="theme-title">
      <h2 id="theme-title" class="section-title">
        <AppIcon name="sparkles" :size="18" />
        ธีมสมุด
      </h2>
      <p class="settings-desc">
        เลือกโทนกระดาษที่อ่านสบายตา — เปลี่ยนแล้วมีผลทุกหน้าและจำไว้ในเครื่อง
      </p>
      <div class="theme-grid" role="group" aria-labelledby="theme-title">
        <button
          v-for="theme in THEMES"
          :key="theme.id"
          type="button"
          class="theme-option"
          :aria-pressed="settings.settings.theme === theme.id"
          @click="chooseTheme(theme.id)"
        >
          <span
            class="theme-preview"
            :style="{ background: theme.preview.bg }"
            aria-hidden="true"
          >
            <span
              class="tp-card"
              :style="{ background: theme.preview.surface, borderColor: theme.isDark ? '#3b443d' : '#00000016' }"
            >
              <span class="tp-line" :style="{ background: theme.preview.ink }" />
              <span class="tp-line short" :style="{ background: theme.preview.ink }" />
              <span class="tp-dot" :style="{ background: theme.preview.accent }" />
            </span>
          </span>
          <span class="theme-name">{{ theme.name }}</span>
          <span class="theme-desc">{{ theme.description }}</span>
          <span
            v-if="settings.settings.theme === theme.id"
            class="theme-check"
            aria-hidden="true"
          >
            <AppIcon name="check" :size="13" />
          </span>
        </button>
      </div>
    </section>

    <section class="settings-card card" aria-labelledby="motion-title">
      <div class="switch-row">
        <div class="switch-copy">
          <h2 id="motion-title" class="section-title">ลดการเคลื่อนไหว</h2>
          <p class="settings-desc">
            ปิดแอนิเมชันและการเลื่อนไหว ใช้เมื่อรู้สึกเวียนหัวหรืออยากให้หน้าจอนิ่งขึ้น
          </p>
        </div>
        <button
          type="button"
          role="switch"
          class="switch"
          :aria-checked="settings.settings.reduceMotion"
          aria-labelledby="motion-title"
          @click="toggleReduceMotion"
        >
          <span class="switch-knob" aria-hidden="true" />
        </button>
      </div>
    </section>

    <section class="settings-card card" aria-labelledby="install-title">
      <h2 id="install-title" class="section-title">
        <AppIcon name="download" :size="18" />
        ติดตั้งบนหน้าจอหลัก
      </h2>
      <p class="settings-desc">
        เปิดจากไอคอนเหมือนแอปจริง ใช้ได้เต็มจอ และใช้งานออฟไลน์ได้แม้ไม่มีอินเทอร์เน็ต
      </p>

      <p v-if="installed" class="install-status">
        <span class="chip chip-success">
          <AppIcon name="check" :size="13" />
          ติดตั้งอยู่บนหน้าจอหลักแล้ว
        </span>
      </p>

      <template v-else>
        <button
          v-if="canInstall"
          type="button"
          class="btn btn-primary install-btn"
          @click="installApp"
        >
          <AppIcon name="download" :size="18" />
          <span>ติดตั้งของจดบนหน้าจอหลัก</span>
        </button>
        <ul class="install-steps">
          <li>
            <span class="install-os" aria-hidden="true">iPhone / iPad</span>
            <span>Safari: แตะปุ่มแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”</span>
          </li>
          <li>
            <span class="install-os" aria-hidden="true">Android</span>
            <span>Chrome: เปิดเมนู ⋮ แล้วเลือก “ติดตั้งแอป” หรือ “เพิ่มไปยังหน้าจอหลัก”</span>
          </li>
        </ul>
      </template>
    </section>

    <section class="settings-card card" aria-labelledby="data-title">
      <h2 id="data-title" class="section-title">
        <AppIcon name="notes" :size="18" />
        ข้อมูลในเครื่อง
      </h2>
      <p class="settings-desc">
        ตอนนี้มี {{ dataSummary }} — ทุกอย่างเก็บอยู่ในเบราว์เซอร์นี้เท่านั้น ไม่มีบัญชีและไม่มีเซิร์ฟเวอร์
      </p>

      <div class="data-actions">
        <button type="button" class="btn btn-ghost" @click="exportBackup">
          <AppIcon name="download" :size="18" />
          <span>ส่งออกไฟล์สำรอง (.json)</span>
        </button>
        <button type="button" class="btn btn-ghost" @click="pickBackupFile">
          <AppIcon name="upload" :size="18" />
          <span>นำเข้าไฟล์สำรอง</span>
        </button>
        <input
          ref="fileInput"
          class="sr-only"
          type="file"
          accept=".json,application/json"
          tabindex="-1"
          aria-hidden="true"
          data-testid="backup-file"
          @change="onFileChange"
        />

        <button type="button" class="btn btn-soft" @click="openLegacyImport">
          <AppIcon name="undo" :size="18" />
          <span>นำเข้าจากของจดเวอร์ชันเดิม (v1)</span>
        </button>
        <p v-if="legacy.hasData" class="legacy-hint found">
          <AppIcon name="sparkles" :size="14" />
          <span>
            พบข้อมูลเดิมในเครื่อง: {{ legacy.summary.lists }} รายการซื้อของ ·
            {{ legacy.summary.goals }} เป้าหมาย · {{ legacy.summary.notes }} โน้ต
          </span>
        </p>
        <p v-else class="legacy-hint">
          ไม่พบข้อมูลจากเวอร์ชันเดิมในเบราว์เซอร์นี้ (ต้องเคยใช้ v1 บนเครื่องเดียวกัน)
        </p>

        <hr class="divider" />

        <button type="button" class="btn btn-danger-soft" @click="resetOpen = true">
          <AppIcon name="trash" :size="18" />
          <span>ล้างข้อมูลทั้งหมด</span>
        </button>
      </div>
    </section>

    <section class="settings-card card about" aria-labelledby="about-title">
      <h2 id="about-title" class="section-title">
        <AppIcon name="leaf" :size="18" />
        เกี่ยวกับของจด
      </h2>
      <p class="settings-desc">ของจด เวอร์ชัน 2.0 — สมุดกระเป๋าสำหรับเรื่องเล็ก ๆ ในวัน</p>
      <p class="about-note">
        ทำขึ้นเพื่อให้การจดของที่ต้องซื้อ เป้าหมายเล็ก ๆ และโน้ตเป็นเรื่องเบา ๆ
        ข้อมูลทุกอย่างอยู่ในเครื่องคุณ ไม่มีการติดตาม ไม่มีโฆษณา และใช้งานได้ออฟไลน์
      </p>
    </section>

    <BaseSheet
      :open="legacyDialogOpen"
      title="นำเข้าข้อมูลจากเวอร์ชันเดิม?"
      @close="legacyDialogOpen = false"
    >
      <div v-if="pendingLegacy" class="sheet-form">
        <p class="sheet-lead">พบข้อมูลเหล่านี้ในเครื่อง:</p>
        <ul class="import-list">
          <li>
            <span aria-hidden="true">🛒</span>
            <span>รายการซื้อของ</span>
            <strong>{{ pendingLegacy.summary.lists }} รายการ</strong>
          </li>
          <li>
            <span aria-hidden="true">🎯</span>
            <span>เป้าหมายและงาน</span>
            <strong>{{ pendingLegacy.summary.goals }} เป้าหมาย</strong>
          </li>
          <li>
            <span aria-hidden="true">📝</span>
            <span>โน้ต</span>
            <strong>{{ pendingLegacy.summary.notes }} โน้ต</strong>
          </li>
        </ul>
        <p class="field-hint">
          ข้อมูลปัจจุบันใน v2 จะถูกแทนที่ด้วยข้อมูลชุดนี้ ส่วนข้อมูลเดิมของ v1 จะยังอยู่เหมือนเดิมไม่ถูกลบ
        </p>
        <div class="sheet-actions">
          <button type="button" class="btn btn-ghost" @click="legacyDialogOpen = false">
            ยกเลิก
          </button>
          <button type="button" class="btn btn-primary" @click="confirmLegacyImport">
            นำเข้าข้อมูล
          </button>
        </div>
      </div>
    </BaseSheet>

    <BaseSheet :open="resetOpen" title="ล้างข้อมูลทั้งหมด?" @close="resetOpen = false">
      <div class="sheet-form">
        <p class="sheet-lead">
          รายการซื้อของ เป้าหมาย และโน้ตทั้งหมดในเครื่องนี้จะถูกลบอย่างถาวร
        </p>
        <p class="field-hint">
          แนะนำให้ส่งออกไฟล์สำรองไว้ก่อน ถ้าเผื่ออยากได้ข้อมูลคืน — ธีมที่เลือกไว้จะยังคงอยู่
        </p>
        <div class="sheet-actions">
          <button type="button" class="btn btn-ghost" @click="resetOpen = false">ยกเลิก</button>
          <button type="button" class="btn btn-danger" @click="confirmReset">
            ล้างข้อมูลทั้งหมด
          </button>
        </div>
      </div>
    </BaseSheet>
  </div>
</template>

<style scoped>
.settings-page {
  gap: 16px;
}

.settings-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 18px 16px;
}

.settings-desc {
  max-width: 62ch;
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.6;
  color: var(--ink-soft);
}

.settings-card .section-title .app-icon {
  color: var(--accent-strong);
}

/* ── themes ─────────────────────────────────────────────────────── */

.theme-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(146px, 1fr));
  gap: 10px;
  margin-top: 6px;
}

.theme-option {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  min-height: 44px;
  padding: 9px 9px 11px;
  font: inherit;
  color: var(--ink);
  text-align: left;
  cursor: pointer;
  background: var(--surface);
  border: 1.5px solid var(--line);
  border-radius: 16px;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease,
    transform 0.15s ease;
}

.theme-option:hover {
  border-color: var(--line-strong);
  transform: translateY(-1px);
}

.theme-option[aria-pressed='true'] {
  border-color: var(--accent-strong);
  box-shadow:
    0 0 0 2px var(--accent-soft),
    3px 3px 0 var(--shadow-color);
}

.theme-preview {
  display: block;
  width: 100%;
  height: 62px;
  padding: 7px;
  margin-bottom: 5px;
  border: 1.5px solid color-mix(in srgb, var(--line-strong) 55%, transparent);
  border-radius: 11px;
}

.tp-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
  height: 100%;
  padding: 7px 8px;
  border: 1px solid;
  border-radius: 7px;
}

.tp-line {
  width: 68%;
  height: 5px;
  border-radius: 99px;
  opacity: 0.86;
}

.tp-line.short {
  width: 42%;
  opacity: 0.45;
}

.tp-dot {
  position: absolute;
  right: 7px;
  bottom: 7px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
}

.theme-name {
  font-family: var(--font-display);
  font-size: 0.94rem;
  font-weight: 600;
  line-height: 1.3;
}

.theme-desc {
  font-size: 0.74rem;
  line-height: 1.45;
  color: var(--ink-soft);
}

.theme-check {
  position: absolute;
  top: 8px;
  right: 8px;
  display: inline-grid;
  place-items: center;
  width: 22px;
  height: 22px;
  color: var(--primary-ink);
  background: var(--primary-bg);
  border-radius: 50%;
  box-shadow: 0 0 0 2px var(--surface);
}

/* ── switch ─────────────────────────────────────────────────────── */

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
}

.switch-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.switch {
  position: relative;
  flex: none;
  width: 54px;
  height: 32px;
  padding: 0;
  cursor: pointer;
  background: var(--ink-faint);
  border: 0;
  border-radius: 999px;
  transition: background-color 0.18s ease;
}

.switch[aria-checked='true'] {
  background: var(--sage-strong);
}

.switch-knob {
  position: absolute;
  top: 4px;
  left: 4px;
  width: 24px;
  height: 24px;
  background: #fffdf8;
  border-radius: 50%;
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.35);
  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
}

.switch[aria-checked='true'] .switch-knob {
  transform: translateX(22px);
}

/* ── install ────────────────────────────────────────────────────── */

.install-status {
  margin: 4px 0 0;
}

.install-btn {
  align-self: flex-start;
  margin-top: 4px;
  white-space: normal;
}

.install-steps {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0;
  margin: 4px 0 0;
  list-style: none;
}

.install-steps li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 8px;
  padding: 9px 11px;
  font-size: 0.84rem;
  line-height: 1.55;
  color: var(--ink-soft);
  background: var(--surface-2);
  border-radius: 12px;
}

.install-os {
  flex: none;
  padding: 1px 8px;
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--ink);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 999px;
}

/* ── data ───────────────────────────────────────────────────────── */

.data-actions {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 9px;
  margin-top: 6px;
}

.data-actions .btn {
  justify-content: flex-start;
  text-align: left;
  white-space: normal;
}

.legacy-hint {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0 2px;
  font-size: 0.8rem;
  line-height: 1.55;
  color: var(--ink-faint);
}

.legacy-hint.found {
  color: var(--success-text);
  font-weight: 500;
}

.legacy-hint .app-icon {
  margin-top: 2px;
}

.about {
  background: color-mix(in srgb, var(--surface) 80%, var(--sage-soft));
}

.about-note {
  max-width: 64ch;
  margin: 2px 0 0;
  font-size: 0.84rem;
  line-height: 1.65;
  color: var(--ink-soft);
}

/* ── sheets ─────────────────────────────────────────────────────── */

.sheet-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.sheet-lead {
  margin: 0;
  font-size: 0.95rem;
  line-height: 1.6;
}

.import-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.import-list li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  font-size: 0.9rem;
  background: var(--surface-2);
  border-radius: 12px;
}

.import-list strong {
  margin-left: auto;
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 600;
  white-space: nowrap;
}

@media (min-width: 720px) {
  .settings-card {
    padding: 20px;
  }

  .data-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .data-actions .btn-soft,
  .data-actions .legacy-hint,
  .data-actions .divider,
  .data-actions .btn-danger-soft {
    grid-column: 1 / -1;
  }

  .data-actions .legacy-hint {
    margin-top: -2px;
  }
}
</style>
