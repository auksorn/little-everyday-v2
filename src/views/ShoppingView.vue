<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import BaseSheet from '../components/BaseSheet.vue'
import ProgressRing from '../components/ProgressRing.vue'
import { LIST_EMOJI } from '../components/icons'
import { navigate } from '../composables/useHashRoute'
import { formatThaiDate, toDateInputValue } from '../lib/date'
import { toneFor } from '../lib/emoji'
import { formatBaht } from '../lib/share'
import { LIST_TONES, listStats } from '../domain/shopping'
import type { ShoppingList, Tone } from '../types'
import { useShoppingStore } from '../stores/shopping'
import { useToastStore } from '../stores/toast'

const shopping = useShoppingStore()
const toast = useToastStore()

const showHistory = ref(false)
const sheetOpen = ref(false)
const name = ref('')
const emoji = ref<string>('🛒')
const tone = ref<Tone>('sage')
const toneTouched = ref(false)

const canSubmit = computed(() => name.value.trim().length > 0)
const previewTone = computed<Tone>(() =>
  toneTouched.value ? tone.value : toneFor(name.value.trim() || 'ของกิน'),
)
const previewName = computed(() => name.value.trim() || 'ชื่อรายการของคุณ')

const suggestions = [
  { label: 'ของกิน', name: 'ของกิน', emoji: '🛒' },
  { label: 'ของใช้ในบ้าน', name: 'ของใช้ในบ้าน', emoji: '🧺' },
  { label: 'ของฝาก', name: 'ของฝาก', emoji: '🎁' },
]

function openSheet(): void {
  name.value = ''
  emoji.value = '🛒'
  tone.value = 'sage'
  toneTouched.value = false
  sheetOpen.value = true
}

function pickSuggestion(item: { name: string; emoji: string }): void {
  name.value = item.name
  emoji.value = item.emoji
  toneTouched.value = false
}

function pickTone(next: Tone): void {
  tone.value = next
  toneTouched.value = true
}

function submit(): void {
  if (!canSubmit.value) return
  const list = shopping.addList({
    name: name.value,
    emoji: emoji.value,
    tone: previewTone.value,
  })
  sheetOpen.value = false
  toast.show(`เพิ่ม "${list.name}" แล้ว`, { tone: 'success' })
  navigate('shopping', list.id)
}

function statsOf(list: ShoppingList) {
  return listStats(list)
}

function dateLabel(timestamp: number): string {
  return formatThaiDate(toDateInputValue(new Date(timestamp)))
}
</script>

<template>
  <div class="page">
    <header class="page-head">
      <div class="page-head-text">
        <p class="eyebrow"><AppIcon name="cart" :size="15" /> ซื้อของ</p>
        <h1 class="page-title">รายการซื้อของ</h1>
        <p class="page-sub">จดไว้ก่อนออกจากบ้าน แล้วค่อยหยิบทีละอย่างโดยไม่ลืมอะไร</p>
      </div>
      <button type="button" class="btn btn-primary" @click="openSheet">
        <AppIcon name="plus" :size="18" />
        <span>รายการใหม่</span>
      </button>
    </header>

    <section class="stack" aria-labelledby="active-title">
      <div class="section-head">
        <h2 id="active-title" class="section-title">
          กำลังซื้อ
          <span class="count-pill">{{ shopping.activeLists.length }}</span>
        </h2>
      </div>

      <div v-if="shopping.activeLists.length > 0" class="list-grid">
        <a
          v-for="list in shopping.activeLists"
          :key="list.id"
          class="list-card"
          :class="`tone-${list.tone}`"
          :href="`#/shopping/${encodeURIComponent(list.id)}`"
        >
          <span class="card-emoji" aria-hidden="true">{{ list.emoji }}</span>
          <span class="card-body">
            <span class="card-name">{{ list.name }}</span>
            <span class="card-meta">
              ต้องซื้อ {{ statsOf(list).pending }} · หยิบแล้ว {{ statsOf(list).picked }}
            </span>
            <span v-if="statsOf(list).estimate > 0" class="card-money">
              ประเมิน ฿{{ formatBaht(statsOf(list).estimate) }}
            </span>
          </span>
          <ProgressRing
            :value="statsOf(list).progress"
            :label="`หยิบแล้ว ${statsOf(list).picked} จาก ${statsOf(list).total} รายการ`"
            :size="56"
          >
            {{ statsOf(list).picked }}/{{ statsOf(list).total }}
          </ProgressRing>
        </a>
      </div>

      <div v-else class="empty">
        <span class="empty-emoji" aria-hidden="true">🧺</span>
        <h3 class="empty-title">ยังไม่มีรายการซื้อของ</h3>
        <p class="empty-text">
          จดของที่ต้องซื้อไว้ก่อนออกจากบ้าน แล้วค่อยติ๊กทีละอย่างตอนหยิบ
        </p>
        <button type="button" class="btn btn-primary" @click="openSheet">
          <AppIcon name="plus" :size="18" />
          <span>เริ่มรายการแรก</span>
        </button>
      </div>
    </section>

    <section v-if="shopping.historyLists.length > 0" class="stack-sm" aria-label="ประวัติการซื้อ">
      <button
        type="button"
        class="history-toggle"
        :aria-expanded="showHistory"
        aria-controls="shopping-history"
        @click="showHistory = !showHistory"
      >
        <span class="history-toggle-label">
          <AppIcon name="check" :size="17" />
          ซื้อเสร็จแล้ว
          <span class="count-pill">{{ shopping.historyLists.length }}</span>
        </span>
        <AppIcon name="chevron" :size="18" class="history-chevron" :class="{ open: showHistory }" />
      </button>

      <div v-if="showHistory" id="shopping-history" class="list-grid">
        <a
          v-for="list in shopping.historyLists"
          :key="list.id"
          class="list-card list-card-done"
          :class="`tone-${list.tone}`"
          :href="`#/shopping/${encodeURIComponent(list.id)}`"
        >
          <span class="card-emoji" aria-hidden="true">{{ list.emoji }}</span>
          <span class="card-body">
            <span class="card-name">{{ list.name }}</span>
            <span class="done-stamp">
              <AppIcon name="check" :size="13" />
              ซื้อครบแล้ว
            </span>
            <span class="card-meta">
              {{ list.completedAt ? dateLabel(list.completedAt) : '' }} ·
              {{ statsOf(list).total }} รายการ
              <template v-if="statsOf(list).spent > 0">
                · ฿{{ formatBaht(statsOf(list).spent) }}
              </template>
            </span>
          </span>
          <AppIcon name="chevron" :size="18" class="card-arrow" />
        </a>
      </div>
    </section>

    <BaseSheet :open="sheetOpen" title="เพิ่มรายการซื้อของ" @close="sheetOpen = false">
      <form class="sheet-form" novalidate @submit.prevent="submit">
        <div class="field">
          <label class="field-label" for="list-name">ชื่อรายการ</label>
          <input
            id="list-name"
            v-model="name"
            class="input"
            type="text"
            name="list-name"
            maxlength="40"
            placeholder="เช่น ของกินประจำสัปดาห์"
            autocomplete="off"
            enterkeyhint="done"
          />
          <div class="suggest-row">
            <span class="field-hint">ลองใช้ชื่อเหล่านี้:</span>
            <button
              v-for="item in suggestions"
              :key="item.label"
              type="button"
              class="chip chip-suggest"
              @click="pickSuggestion(item)"
            >
              {{ item.emoji }} {{ item.label }}
            </button>
          </div>
        </div>

        <div>
          <span id="list-emoji-label" class="option-label">ไอคอนประจำรายการ</span>
          <div class="emoji-grid" role="group" aria-labelledby="list-emoji-label">
            <button
              v-for="option in LIST_EMOJI"
              :key="option"
              type="button"
              class="emoji-option"
              :aria-label="`ไอคอน ${option}`"
              :aria-pressed="emoji === option"
              @click="emoji = option"
            >
              {{ option }}
            </button>
          </div>
        </div>

        <div>
          <span id="list-tone-label" class="option-label">สีการ์ด</span>
          <div class="tone-options" role="group" aria-labelledby="list-tone-label">
            <button
              v-for="item in LIST_TONES"
              :key="item.key"
              type="button"
              class="tone-option"
              :class="`tone-${item.key}`"
              :aria-pressed="previewTone === item.key"
              @click="pickTone(item.key)"
            >
              <span class="tone-dot" aria-hidden="true" />
              {{ item.label }}
            </button>
          </div>
        </div>

        <div class="preview-card" :class="`tone-${previewTone}`" aria-hidden="true">
          <span class="preview-emoji">{{ emoji }}</span>
          <span class="preview-text">
            <span class="preview-eyebrow">ตัวอย่างการ์ด</span>
            <span class="preview-name">{{ previewName }}</span>
          </span>
        </div>

        <div class="sheet-actions">
          <button type="button" class="btn btn-ghost" @click="sheetOpen = false">ยกเลิก</button>
          <button type="submit" class="btn btn-primary" :disabled="!canSubmit">
            <AppIcon name="plus" :size="17" />
            <span>สร้างรายการ</span>
          </button>
        </div>
      </form>
    </BaseSheet>
  </div>
</template>

<style scoped>
.list-grid {
  display: grid;
  gap: 11px;
}

@media (min-width: 760px) {
  .list-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 14px;
  }
}

.list-card {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 14px;
  color: var(--ink);
  text-decoration: none;
  background: var(--tone-bg);
  border: 1.5px solid color-mix(in srgb, var(--tone-bar) 36%, transparent);
  border-radius: 19px;
  box-shadow: 3px 3px 0 var(--shadow-color);
  transition:
    transform 0.16s ease,
    box-shadow 0.16s ease;
}

.list-card:hover {
  box-shadow: 4px 4px 0 var(--shadow-color);
  transform: translate(-1px, -1px);
}

.list-card-done {
  background: color-mix(in srgb, var(--tone-bg) 62%, var(--surface));
}

.card-emoji {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 48px;
  height: 48px;
  font-size: 1.5rem;
  line-height: 1;
  background: var(--tone-chip);
  border-radius: 15px;
}

.card-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.card-name {
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 600;
  line-height: 1.32;
  overflow-wrap: anywhere;
}

.card-meta {
  font-size: 0.82rem;
  line-height: 1.45;
  color: var(--ink-soft);
}

.card-money {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--ink-soft);
}

.done-stamp {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 3px;
  margin: 3px 0 1px;
  padding: 1px 7px;
  font-size: 0.72rem;
  font-weight: 700;
  line-height: 1.5;
  color: var(--success-text);
  background: var(--sage-softer);
  border: 1.5px solid color-mix(in srgb, var(--sage-strong) 55%, transparent);
  border-radius: 7px;
  transform: rotate(-1.5deg);
}

.card-arrow {
  flex: none;
  color: var(--ink-faint);
}

.history-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  min-height: 48px;
  padding: 10px 14px;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--ink-soft);
  cursor: pointer;
  background: color-mix(in srgb, var(--surface) 55%, transparent);
  border: 1.5px dashed var(--line-strong);
  border-radius: 15px;
}

.history-toggle:hover {
  color: var(--ink);
  background: var(--surface);
}

.history-toggle-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.history-chevron {
  transition: transform 0.2s ease;
}

.history-chevron.open {
  transform: rotate(90deg);
}

/* ── sheet form ─────────────────────────────────────────────────────── */

.sheet-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.suggest-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
}

.chip-suggest {
  min-height: 32px;
  padding: 3px 10px;
  font-family: inherit;
  color: var(--ink);
  cursor: pointer;
}

.chip-suggest:hover {
  background: var(--accent-soft);
  border-color: var(--accent);
}

.preview-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background: var(--tone-bg);
  border: 1.5px solid color-mix(in srgb, var(--tone-bar) 36%, transparent);
  border-radius: 17px;
}

.preview-emoji {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  font-size: 1.4rem;
  background: var(--tone-chip);
  border-radius: 13px;
}

.preview-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.preview-eyebrow {
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ink-soft);
}

.preview-name {
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
</style>
