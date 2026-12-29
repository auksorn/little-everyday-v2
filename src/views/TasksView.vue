<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import BaseSheet from '../components/BaseSheet.vue'
import { GOAL_EMOJI } from '../components/icons'
import { navigate } from '../composables/useHashRoute'
import { dueStatus, formatThaiDate, toDateInputValue } from '../lib/date'
import { toneFor } from '../lib/emoji'
import { goalStats } from '../domain/tasks'
import type { Goal } from '../types'
import { useTasksStore } from '../stores/tasks'
import { useToastStore } from '../stores/toast'

const tasks = useTasksStore()
const toast = useToastStore()

const showHistory = ref(false)
const sheetOpen = ref(false)
const title = ref('')
const emoji = ref<string>('🎯')
const dueDate = ref('')

const canSubmit = computed(() => title.value.trim().length > 0)

const suggestions = [
  { label: 'งานบ้าน', emoji: '🧹' },
  { label: 'ออกกำลังกาย', emoji: '🏃' },
  { label: 'อ่านหนังสือ', emoji: '📚' },
]

function openSheet(): void {
  title.value = ''
  emoji.value = '🎯'
  dueDate.value = ''
  sheetOpen.value = true
}

function pickSuggestion(item: { label: string; emoji: string }): void {
  title.value = item.label
  emoji.value = item.emoji
}

function submit(): void {
  if (!canSubmit.value) return
  const goal = tasks.addGoal({
    title: title.value,
    emoji: emoji.value,
    dueDate: dueDate.value || null,
  })
  sheetOpen.value = false
  toast.show(`เพิ่ม "${goal.title}" แล้ว`, { tone: 'success' })
  navigate('tasks', goal.id)
}

function dueFor(goal: Goal) {
  return goal.dueDate ? dueStatus(goal.dueDate) : null
}

function completedLabel(goal: Goal): string {
  if (!goal.completedAt) return ''
  return formatThaiDate(toDateInputValue(new Date(goal.completedAt)))
}

function statsOf(goal: Goal) {
  return goalStats(goal)
}
</script>

<template>
  <div class="page">
    <header class="page-head">
      <div class="page-head-text">
        <p class="eyebrow"><AppIcon name="tasks" :size="15" /> สิ่งที่ต้องทำ</p>
        <h1 class="page-title">งานและเป้าหมาย</h1>
        <p class="page-sub">แบ่งเรื่องใหญ่เป็นขั้นเล็ก ๆ แล้วค่อย ๆ ทำทีละอย่าง</p>
      </div>
      <button type="button" class="btn btn-primary" @click="openSheet">
        <AppIcon name="plus" :size="18" />
        <span>เป้าหมายใหม่</span>
      </button>
    </header>

    <section class="stack" aria-labelledby="active-goals-title">
      <div class="section-head">
        <h2 id="active-goals-title" class="section-title">
          กำลังทำ
          <span class="count-pill">{{ tasks.activeGoals.length }}</span>
        </h2>
      </div>

      <div v-if="tasks.activeGoals.length > 0" class="goal-grid">
        <a
          v-for="goal in tasks.activeGoals"
          :key="goal.id"
          class="goal-card"
          :href="`#/tasks/${encodeURIComponent(goal.id)}`"
        >
          <span class="goal-top">
            <span class="goal-emoji" :class="`tone-${toneFor(goal.title)}`" aria-hidden="true">
              {{ goal.emoji }}
            </span>
            <span class="goal-heading">
              <span class="goal-title">{{ goal.title }}</span>
              <span v-if="dueFor(goal)" class="chip" :class="`chip-${dueFor(goal)?.state}`">
                <AppIcon name="calendar" :size="13" />
                {{ dueFor(goal)?.label }}
              </span>
            </span>
            <AppIcon name="chevron" :size="18" class="goal-arrow" />
          </span>

          <span class="goal-progress">
            <span
              class="bar"
              role="progressbar"
              aria-valuemin="0"
              aria-valuemax="100"
              :aria-valuenow="statsOf(goal).progress"
              :aria-label="`ทำแล้ว ${statsOf(goal).done} จาก ${statsOf(goal).total} ขั้นตอน`"
            >
              <span class="bar-fill" :style="{ width: `${statsOf(goal).progress}%` }" />
            </span>
            <span class="goal-counts">
              <template v-if="statsOf(goal).total > 0">
                ทำแล้ว {{ statsOf(goal).done }} จาก {{ statsOf(goal).total }} ขั้นตอน
              </template>
              <template v-else>ยังไม่มีขั้นตอน — เปิดไปเพิ่มได้เลย</template>
              <strong v-if="statsOf(goal).total > 0">{{ statsOf(goal).progress }}%</strong>
            </span>
          </span>
        </a>
      </div>

      <div v-else class="empty">
        <span class="empty-emoji" aria-hidden="true">🎯</span>
        <h3 class="empty-title">ยังไม่มีเป้าหมาย</h3>
        <p class="empty-text">
          ลองตั้งเป้าหมายเล็ก ๆ ที่ทำได้ในไม่กี่วัน เช่น งานบ้าน недеนี้ หรือออกกำลังกาย 3 ครั้ง
          แล้วแบ่งเป็นขั้นตอนสั้น ๆ ข้างใน
        </p>
        <button type="button" class="btn btn-primary" @click="openSheet">
          <AppIcon name="plus" :size="18" />
          <span>เริ่มเป้าหมายแรก</span>
        </button>
      </div>
    </section>

    <section v-if="tasks.historyGoals.length > 0" class="stack-sm" aria-label="เป้าหมายที่สำเร็จ">
      <button
        type="button"
        class="history-toggle"
        :aria-expanded="showHistory"
        aria-controls="tasks-history"
        @click="showHistory = !showHistory"
      >
        <span class="history-toggle-label">
          <AppIcon name="check" :size="17" />
          ทำสำเร็จแล้ว
          <span class="count-pill">{{ tasks.historyGoals.length }}</span>
        </span>
        <AppIcon name="chevron" :size="18" class="history-chevron" :class="{ open: showHistory }" />
      </button>

      <div v-if="showHistory" id="tasks-history" class="goal-grid">
        <a
          v-for="goal in tasks.historyGoals"
          :key="goal.id"
          class="goal-card goal-card-done"
          :href="`#/tasks/${encodeURIComponent(goal.id)}`"
        >
          <span class="goal-top">
            <span class="goal-emoji" :class="`tone-${toneFor(goal.title)}`" aria-hidden="true">
              {{ goal.emoji }}
            </span>
            <span class="goal-heading">
              <span class="goal-title">{{ goal.title }}</span>
              <span class="done-stamp">
                <AppIcon name="check" :size="13" />
                สำเร็จแล้ว · {{ completedLabel(goal) }}
              </span>
              <span class="goal-done-meta">
                ครบ {{ statsOf(goal).total }} ขั้นตอน
              </span>
            </span>
            <AppIcon name="chevron" :size="18" class="goal-arrow" />
          </span>
        </a>
      </div>
    </section>

    <BaseSheet :open="sheetOpen" title="เพิ่มเป้าหมายใหม่" @close="sheetOpen = false">
      <form class="sheet-form" novalidate @submit.prevent="submit">
        <div class="field">
          <label class="field-label" for="goal-title">อยากทำอะไรให้สำเร็จ?</label>
          <input
            id="goal-title"
            v-model="title"
            class="input"
            type="text"
            name="goal-title"
            maxlength="40"
            placeholder="เช่น งานบ้านสัปดาห์นี้"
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
          <span id="goal-emoji-label" class="option-label">ไอคอนประจำเป้าหมาย</span>
          <div class="emoji-grid" role="group" aria-labelledby="goal-emoji-label">
            <button
              v-for="option in GOAL_EMOJI"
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

        <div class="field">
          <label class="field-label" for="goal-due">กำหนดเสร็จ (ไม่บังคับ)</label>
          <input id="goal-due" v-model="dueDate" class="input" type="date" name="goal-due" />
          <p class="field-hint">เว้นว่างไว้ได้ถ้ายังไม่แน่ใจ — ค่อยเพิ่มทีหลังได้</p>
        </div>

        <div class="sheet-actions">
          <button type="button" class="btn btn-ghost" @click="sheetOpen = false">ยกเลิก</button>
          <button type="submit" class="btn btn-primary" :disabled="!canSubmit">
            <AppIcon name="plus" :size="17" />
            <span>สร้างเป้าหมาย</span>
          </button>
        </div>
      </form>
    </BaseSheet>
  </div>
</template>

<style scoped>
.goal-grid {
  display: grid;
  gap: 11px;
}

@media (min-width: 760px) {
  .goal-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 14px;
  }
}

.goal-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  color: var(--ink);
  text-decoration: none;
  background: var(--surface);
  border: 1.5px solid var(--line);
  border-radius: 19px;
  box-shadow: 3px 3px 0 var(--shadow-color);
  transition:
    transform 0.16s ease,
    box-shadow 0.16s ease;
}

.goal-card:hover {
  box-shadow: 4px 4px 0 var(--shadow-color);
  transform: translate(-1px, -1px);
}

.goal-card-done {
  gap: 0;
  background: color-mix(in srgb, var(--surface) 72%, var(--surface-2));
  box-shadow: 3px 3px 0 var(--shadow-color);
}

.goal-top {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.goal-emoji {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 46px;
  height: 46px;
  font-size: 1.42rem;
  line-height: 1;
  background: var(--tone-bg);
  border-radius: 14px;
}

.goal-heading {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  min-width: 0;
}

.goal-title {
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.goal-heading .chip {
  white-space: normal;
  text-align: left;
}

.goal-arrow {
  flex: none;
  margin-top: 4px;
  color: var(--ink-faint);
}

.goal-progress {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.bar {
  display: block;
  width: 100%;
  height: 10px;
  overflow: hidden;
  background: var(--surface-2);
  border: 1px solid var(--line);
  border-radius: 999px;
}

.bar-fill {
  display: block;
  height: 100%;
  background: var(--sage-strong);
  border-radius: 999px;
  transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}

[data-theme='night'] .bar-fill {
  background: var(--sage);
}

.goal-counts {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  font-size: 0.8rem;
  line-height: 1.45;
  color: var(--ink-soft);
}

.goal-counts strong {
  flex: none;
  font-family: var(--font-display);
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--ink);
}

.goal-done-meta {
  font-size: 0.8rem;
  color: var(--ink-soft);
}

.done-stamp {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 8px;
  font-size: 0.74rem;
  font-weight: 700;
  line-height: 1.5;
  color: var(--success-text);
  background: var(--sage-softer);
  border: 1.5px solid color-mix(in srgb, var(--sage-strong) 55%, transparent);
  border-radius: 7px;
  transform: rotate(-1.2deg);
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
</style>
