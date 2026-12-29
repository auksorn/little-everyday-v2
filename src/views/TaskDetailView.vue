<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import BaseSheet from '../components/BaseSheet.vue'
import { GOAL_EMOJI } from '../components/icons'
import { navigate } from '../composables/useHashRoute'
import { dueStatus, formatThaiDate, formatThaiDateFull, toDateInputValue } from '../lib/date'
import { toneFor } from '../lib/emoji'
import { formatGoalText, shareText } from '../lib/share'
import { goalStats } from '../domain/tasks'
import type { Todo } from '../types'
import { useTasksStore } from '../stores/tasks'
import { useToastStore } from '../stores/toast'

const props = defineProps<{ goalId: string }>()

const tasks = useTasksStore()
const toast = useToastStore()

const EMPTY_STATS = { total: 0, done: 0, pending: 0, progress: 0 }

const goal = computed(() => tasks.getGoal(props.goalId))
const stats = computed(() => (goal.value ? goalStats(goal.value) : EMPTY_STATS))
const isCompleted = computed(() => goal.value?.completedAt != null)
const pendingTodos = computed(() => goal.value?.todos.filter((todo) => !todo.done) ?? [])
const doneTodos = computed(() => goal.value?.todos.filter((todo) => todo.done) ?? [])
const canComplete = computed(
  () => !isCompleted.value && stats.value.total > 0 && pendingTodos.value.length === 0,
)
const goalDue = computed(() => (goal.value?.dueDate ? dueStatus(goal.value.dueDate) : null))

const newTodo = ref('')
const newDue = ref('')
const liveMessage = ref('')

function completedLabel(): string {
  if (!goal.value?.completedAt) return ''
  return formatThaiDateFull(toDateInputValue(new Date(goal.value.completedAt)))
}

function todoDue(todo: Todo) {
  if (!todo.dueDate) return null
  return todo.done ? null : dueStatus(todo.dueDate)
}

function addTodo(): void {
  const text = newTodo.value.trim()
  if (!text || !goal.value || isCompleted.value) return
  if (tasks.addTodo(props.goalId, text, newDue.value || null)) {
    newTodo.value = ''
    newDue.value = ''
    liveMessage.value = `เพิ่มขั้นตอน ${text} แล้ว`
  }
}

function toggleTodo(todo: Todo): void {
  if (isCompleted.value) return
  tasks.toggleTodo(props.goalId, todo.id)
  liveMessage.value = todo.done ? `ยกเลิก ${todo.text} แล้ว` : `ทำ ${todo.text} เสร็จแล้ว`
}

function deleteTodo(todo: Todo): void {
  const current = goal.value
  const index = current ? current.todos.findIndex((entry) => entry.id === todo.id) : -1
  if (!current || index === -1) return
  tasks.removeTodo(props.goalId, todo.id)
  liveMessage.value = ''
  toast.show(`ลบ "${todo.text}" แล้ว`, {
    actionLabel: 'เลื่อนกลับ',
    onAction: () => tasks.restoreTodos(props.goalId, [{ todo, index }]),
  })
}

function clearDone(): void {
  const current = goal.value
  const placements = current
    ? current.todos
        .map((todo, index) => ({ todo, index }))
        .filter((entry) => entry.todo.done)
    : []
  if (placements.length === 0) return
  tasks.clearDone(props.goalId)
  toast.show(`ล้าง ${placements.length} ขั้นตอนที่ทำแล้ว`, {
    actionLabel: 'เลื่อนกลับ',
    onAction: () => tasks.restoreTodos(props.goalId, placements),
  })
}

function completeGoal(): void {
  if (tasks.completeGoal(props.goalId)) {
    toast.show('ทำครบทุกขั้นตอนแล้ว! 🎉', { tone: 'success' })
  }
}

function reopenGoal(): void {
  tasks.reopenGoal(props.goalId)
  toast.show('นำกลับมาไว้ในรายการที่กำลังทำแล้ว', { tone: 'neutral' })
}

async function shareGoal(): Promise<void> {
  if (!goal.value) return
  const outcome = await shareText(formatGoalText(goal.value), goal.value.title)
  if (outcome === 'shared') toast.show('แชร์เป้าหมายแล้ว', { tone: 'success' })
  else if (outcome === 'copied')
    toast.show('คัดลอกเป้าหมายไว้ในคลิปบอร์ดแล้ว', { tone: 'success' })
  else if (outcome === 'failed') toast.show('แชร์ไม่สำเร็จ ลองใหม่อีกครั้ง', { tone: 'error' })
}

/* ── todo edit sheet ─────────────────────────────────────────────── */

const editingTodo = ref<Todo | null>(null)
const todoText = ref('')
const todoDueInput = ref('')

const canSaveTodo = computed(() => todoText.value.trim().length > 0)

function openTodoSheet(todo: Todo): void {
  editingTodo.value = todo
  todoText.value = todo.text
  todoDueInput.value = todo.dueDate ?? ''
}

function closeTodoSheet(): void {
  editingTodo.value = null
}

function saveTodo(): void {
  const todo = editingTodo.value
  if (!todo || !canSaveTodo.value) return
  tasks.updateTodo(props.goalId, todo.id, {
    text: todoText.value,
    dueDate: todoDueInput.value || null,
  })
  editingTodo.value = null
  toast.show('บันทึกแล้ว', { tone: 'success' })
}

/* ── goal meta edit sheet ────────────────────────────────────────── */

const metaOpen = ref(false)
const metaTitle = ref('')
const metaEmoji = ref('🎯')
const metaDue = ref('')

const canSaveMeta = computed(() => metaTitle.value.trim().length > 0)

function openMeta(): void {
  if (!goal.value) return
  metaTitle.value = goal.value.title
  metaEmoji.value = goal.value.emoji
  metaDue.value = goal.value.dueDate ?? ''
  metaOpen.value = true
}

function saveMeta(): void {
  if (!canSaveMeta.value) return
  tasks.updateGoalMeta(props.goalId, {
    title: metaTitle.value,
    emoji: metaEmoji.value,
    dueDate: metaDue.value || null,
  })
  metaOpen.value = false
  toast.show('บันทึกแล้ว', { tone: 'success' })
}

function deleteGoal(): void {
  const current = goal.value
  if (!current) return
  const goalId = current.id
  const index = tasks.goals.findIndex((entry) => entry.id === goalId)
  metaOpen.value = false
  tasks.removeGoal(goalId)
  navigate('tasks')
  toast.show(`ลบ "${current.title}" แล้ว`, {
    actionLabel: 'เลื่อนกลับ',
    onAction: () => {
      tasks.restoreGoal(current, index)
      navigate('tasks', goalId)
    },
  })
}
</script>

<template>
  <div class="page task-detail">
    <template v-if="goal">
      <a class="back-link" href="#/tasks">
        <AppIcon name="back" :size="17" />
        เป้าหมายทั้งหมด
      </a>

      <header class="detail-head">
        <div class="detail-top">
          <span
            class="detail-emoji"
            :class="`tone-${toneFor(goal.title)}`"
            aria-hidden="true"
          >
            {{ goal.emoji }}
          </span>
          <div class="detail-title-wrap">
            <p class="eyebrow">เป้าหมาย</p>
            <h1 class="detail-title">{{ goal.title }}</h1>
            <p v-if="goalDue" class="detail-meta">
              <span class="chip" :class="`chip-${goalDue.state}`">
                <AppIcon name="calendar" :size="13" />
                {{ goalDue.label }}
              </span>
            </p>
            <p v-else class="detail-meta">ไม่มีกำหนดตายตัว — ค่อย ๆ ทำได้ตามจังหวะของตัวเอง</p>
          </div>
          <div class="detail-actions">
            <button
              type="button"
              class="icon-btn bordered"
              aria-label="แชร์เป้าหมายนี้"
              title="แชร์เป้าหมายนี้"
              @click="shareGoal"
            >
              <AppIcon name="share" :size="19" />
            </button>
            <button
              type="button"
              class="icon-btn bordered"
              aria-label="แก้ไขข้อมูลเป้าหมาย"
              title="แก้ไขข้อมูลเป้าหมาย"
              @click="openMeta"
            >
              <AppIcon name="edit" :size="19" />
            </button>
          </div>
        </div>

        <div class="detail-progress">
          <span
            class="bar"
            role="progressbar"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-valuenow="stats.progress"
            :aria-label="`ทำแล้ว ${stats.done} จาก ${stats.total} ขั้นตอน`"
          >
            <span class="bar-fill" :style="{ width: `${stats.progress}%` }" />
          </span>
          <div class="progress-row">
            <span class="progress-line">
              <template v-if="stats.total > 0">
                ทำแล้ว <strong>{{ stats.done }}</strong> จาก {{ stats.total }} ขั้นตอน
              </template>
              <template v-else>ยังไม่มีขั้นตอน</template>
            </span>
            <strong v-if="stats.total > 0" class="progress-pct">{{ stats.progress }}%</strong>
          </div>
        </div>
      </header>

      <div v-if="isCompleted" class="done-banner">
        <span class="done-icon" aria-hidden="true"><AppIcon name="check" :size="19" /></span>
        <p class="done-text">
          <strong>ทำครบทุกขั้นตอนแล้ว</strong>
          <span>เมื่อ {{ completedLabel() }}</span>
        </p>
        <button type="button" class="btn btn-ghost btn-sm" @click="reopenGoal">
          <AppIcon name="undo" :size="16" />
          <span>ทำต่อ</span>
        </button>
      </div>

      <form v-if="!isCompleted" class="todo-form" @submit.prevent="addTodo">
        <label class="sr-only" for="new-todo">เพิ่มขั้นตอนใหม่</label>
        <input
          id="new-todo"
          v-model="newTodo"
          class="input todo-input"
          type="text"
          name="new-todo"
          maxlength="160"
          placeholder="เพิ่มขั้นตอนเล็ก ๆ เช่น ซักผ้าสี"
          autocomplete="off"
          enterkeyhint="done"
        />
        <input
          v-model="newDue"
          class="input input-sm todo-date"
          type="date"
          name="new-todo-due"
          aria-label="กำหนดส่ง (ไม่บังคับ)"
          title="กำหนดส่ง (ไม่บังคับ)"
        />
        <button type="submit" class="btn btn-primary todo-add" :disabled="!newTodo.trim()">
          <AppIcon name="plus" :size="18" />
          <span>เพิ่ม</span>
        </button>
      </form>
      <p class="sr-only" aria-live="polite">{{ liveMessage }}</p>

      <div v-if="stats.total === 0" class="empty">
        <span class="empty-emoji" aria-hidden="true">🪜</span>
        <h2 class="empty-title">ยังไม่มีขั้นตอนในเป้าหมายนี้</h2>
        <p class="empty-text">
          ลองแบ่งเป็นขั้นเล็ก ๆ ที่ทำได้ในหนึ่งวัน เช่น "ซักผ้าสี" หรือ "อ่าน 10 หน้า"
          แล้วค่อยติ๊กทีละขั้น
        </p>
      </div>

      <template v-else>
        <section v-if="pendingTodos.length > 0" class="stack-sm" aria-labelledby="pending-todos-title">
          <div class="section-head">
            <h2 id="pending-todos-title" class="section-title">
              ยังไม่เสร็จ
              <span class="count-pill">{{ pendingTodos.length }}</span>
            </h2>
          </div>
          <ul class="item-list">
            <li v-for="todo in pendingTodos" :key="todo.id" class="item-row">
              <button
                type="button"
                class="check-btn"
                :aria-pressed="false"
                :aria-label="`ทำเครื่องหมายว่าทำ ${todo.text} เสร็จแล้ว`"
                :disabled="isCompleted"
                @click="toggleTodo(todo)"
              >
                <span class="check-box" aria-hidden="true" />
              </button>
              <span class="item-body">
                <span class="item-name">{{ todo.text }}</span>
                <span v-if="todoDue(todo)" class="chip" :class="`chip-${todoDue(todo)?.state}`">
                  <AppIcon name="calendar" :size="12" />
                  {{ todoDue(todo)?.label }}
                </span>
              </span>
              <button
                type="button"
                class="icon-btn item-action"
                :aria-label="`แก้ไข ${todo.text}`"
                @click="openTodoSheet(todo)"
              >
                <AppIcon name="edit" :size="18" />
              </button>
              <button
                type="button"
                class="icon-btn item-action danger"
                :aria-label="`ลบ ${todo.text}`"
                @click="deleteTodo(todo)"
              >
                <AppIcon name="trash" :size="18" />
              </button>
            </li>
          </ul>
        </section>

        <section v-if="doneTodos.length > 0" class="stack-sm" aria-labelledby="done-todos-title">
          <div class="section-head">
            <h2 id="done-todos-title" class="section-title">
              ทำแล้ว
              <span class="count-pill">{{ doneTodos.length }}</span>
            </h2>
            <button
              v-if="!isCompleted"
              type="button"
              class="btn btn-plain btn-sm"
              @click="clearDone"
            >
              <AppIcon name="trash" :size="15" />
              <span>ล้างที่ทำแล้ว</span>
            </button>
          </div>
          <ul class="item-list">
            <li v-for="todo in doneTodos" :key="todo.id" class="item-row picked">
              <button
                type="button"
                class="check-btn"
                :aria-pressed="true"
                :aria-label="
                  isCompleted
                    ? `${todo.text} ทำเสร็จแล้ว`
                    : `ยกเลิกว่าทำ ${todo.text} เสร็จแล้ว`
                "
                :disabled="isCompleted"
                @click="toggleTodo(todo)"
              >
                <span class="check-box" aria-hidden="true">
                  <AppIcon name="check" :size="15" />
                </span>
              </button>
              <span class="item-body">
                <span class="item-name">{{ todo.text }}</span>
                <span v-if="todo.dueDate" class="chip chip-upcoming">
                  <AppIcon name="calendar" :size="12" />
                  {{ formatThaiDate(todo.dueDate) }}
                </span>
              </span>
              <button
                type="button"
                class="icon-btn item-action"
                :aria-label="`แก้ไข ${todo.text}`"
                @click="openTodoSheet(todo)"
              >
                <AppIcon name="edit" :size="18" />
              </button>
              <button
                type="button"
                class="icon-btn item-action danger"
                :aria-label="`ลบ ${todo.text}`"
                @click="deleteTodo(todo)"
              >
                <AppIcon name="trash" :size="18" />
              </button>
            </li>
          </ul>
        </section>
      </template>

      <div v-if="!isCompleted" class="complete-area">
        <button
          type="button"
          class="btn btn-primary btn-block"
          :disabled="!canComplete"
          @click="completeGoal"
        >
          <AppIcon name="check" :size="18" />
          <span>ทำเสร็จ — ครบทุกขั้นตอน</span>
        </button>
        <p v-if="!canComplete" class="complete-hint">
          <template v-if="stats.total === 0">เพิ่มขั้นตอนอย่างน้อยหนึ่งอย่างก่อนนะ</template>
          <template v-else>เหลืออีก {{ pendingTodos.length }} ขั้นตอนให้ทำก่อน</template>
        </p>
      </div>

      <p v-if="isCompleted" class="closed-hint">
        เป้าหมายนี้ถูกเก็บไว้ในประวัติแล้ว — กด "ทำต่อ" เพื่อนำกลับมาใช้ใหม่
      </p>

      <!-- todo edit sheet -->
      <BaseSheet
        :open="editingTodo !== null"
        title="แก้ไขขั้นตอน"
        @close="closeTodoSheet"
      >
        <form class="sheet-form" novalidate @submit.prevent="saveTodo">
          <div class="field">
            <label class="field-label" for="edit-todo-text">รายละเอียดขั้นตอน</label>
            <textarea
              id="edit-todo-text"
              v-model="todoText"
              class="textarea"
              rows="3"
              maxlength="160"
            />
          </div>
          <div class="field">
            <label class="field-label" for="edit-todo-due">กำหนดส่ง (ไม่บังคับ)</label>
            <input id="edit-todo-due" v-model="todoDueInput" class="input" type="date" />
          </div>
          <div class="sheet-actions">
            <button type="button" class="btn btn-ghost" @click="closeTodoSheet">ยกเลิก</button>
            <button type="submit" class="btn btn-primary" :disabled="!canSaveTodo">บันทึก</button>
          </div>
        </form>
      </BaseSheet>

      <!-- goal meta edit sheet -->
      <BaseSheet :open="metaOpen" title="แก้ไขเป้าหมาย" @close="metaOpen = false">
        <form class="sheet-form" novalidate @submit.prevent="saveMeta">
          <div class="field">
            <label class="field-label" for="meta-goal-title">ชื่อเป้าหมาย</label>
            <input
              id="meta-goal-title"
              v-model="metaTitle"
              class="input"
              type="text"
              maxlength="40"
              autocomplete="off"
            />
          </div>
          <div>
            <span id="meta-goal-emoji-label" class="option-label">ไอคอนประจำเป้าหมาย</span>
            <div class="emoji-grid" role="group" aria-labelledby="meta-goal-emoji-label">
              <button
                v-for="option in GOAL_EMOJI"
                :key="option"
                type="button"
                class="emoji-option"
                :aria-label="`ไอคอน ${option}`"
                :aria-pressed="metaEmoji === option"
                @click="metaEmoji = option"
              >
                {{ option }}
              </button>
            </div>
          </div>
          <div class="field">
            <label class="field-label" for="meta-goal-due">กำหนดเสร็จ (ไม่บังคับ)</label>
            <input id="meta-goal-due" v-model="metaDue" class="input" type="date" />
          </div>
          <div class="sheet-actions">
            <button type="button" class="btn btn-ghost" @click="metaOpen = false">ยกเลิก</button>
            <button type="submit" class="btn btn-primary" :disabled="!canSaveMeta">บันทึก</button>
          </div>
          <hr class="divider" />
          <button type="button" class="btn btn-danger-soft btn-block" @click="deleteGoal">
            <AppIcon name="trash" :size="17" />
            <span>ลบเป้าหมายนี้</span>
          </button>
        </form>
      </BaseSheet>
    </template>

    <template v-else>
      <a class="back-link" href="#/tasks">
        <AppIcon name="back" :size="17" />
        เป้าหมายทั้งหมด
      </a>
      <div class="empty">
        <span class="empty-emoji" aria-hidden="true">🔎</span>
        <h1 class="empty-title">ไม่พบเป้าหมายนี้</h1>
        <p class="empty-text">เป้าหมายอาจถูกลบไปแล้ว หรือลิงก์อาจไม่ถูกต้อง</p>
        <a class="btn btn-primary" href="#/tasks">กลับไปหน้าเป้าหมาย</a>
      </div>
    </template>
  </div>
</template>

<style scoped>
.task-detail {
  gap: 18px;
}

.detail-head {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  background: var(--surface);
  border: 1.5px solid var(--line);
  border-radius: 22px;
  box-shadow: 3px 3px 0 var(--shadow-color);
}

.detail-top {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.detail-emoji {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 56px;
  height: 56px;
  font-size: 1.78rem;
  line-height: 1;
  background: var(--tone-bg);
  border-radius: 17px;
}

.detail-title-wrap {
  flex: 1;
  min-width: 0;
}

.detail-title {
  margin: 2px 0 0;
  font-family: var(--font-display);
  font-size: clamp(1.4rem, 4.6vw, 1.75rem);
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.012em;
  overflow-wrap: anywhere;
}

.detail-meta {
  margin: 5px 0 0;
  font-size: 0.8rem;
  line-height: 1.5;
  color: var(--ink-soft);
}

.detail-meta .chip {
  white-space: normal;
  text-align: left;
}

.detail-actions {
  display: flex;
  flex: none;
  gap: 6px;
}

.detail-progress {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 13px;
  border-top: 1.5px dashed var(--line);
}

.bar {
  display: block;
  width: 100%;
  height: 11px;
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

.progress-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.progress-line {
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--ink-soft);
}

.progress-line strong {
  font-family: var(--font-display);
  font-size: 1.02rem;
  color: var(--ink);
}

.progress-pct {
  flex: none;
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 600;
}

.done-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 12px;
  padding: 12px 14px;
  background: var(--surface);
  border: 1.5px solid var(--sage-strong);
  border-radius: 18px;
  box-shadow: 3px 3px 0 var(--shadow-color);
  animation: stamp-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes stamp-in {
  from {
    opacity: 0;
    transform: scale(0.96) rotate(-1deg);
  }
  to {
    opacity: 1;
    transform: scale(1) rotate(0);
  }
}

.done-icon {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 38px;
  height: 38px;
  color: var(--success-text);
  background: var(--sage-soft);
  border-radius: 50%;
}

.done-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  margin: 0;
  line-height: 1.45;
}

.done-text strong {
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 600;
  color: var(--success-text);
}

.done-text span {
  font-size: 0.8rem;
  color: var(--ink-soft);
}

.todo-form {
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-areas:
    'text add'
    'date date';
  gap: 8px;
}

.todo-input {
  grid-area: text;
  min-width: 0;
}

.todo-add {
  grid-area: add;
  padding-inline: 14px;
}

.todo-date {
  grid-area: date;
  min-width: 0;
}

@media (min-width: 620px) {
  .todo-form {
    grid-template-columns: 1fr 172px auto;
    grid-template-areas: 'text date add';
  }
}

.item-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.item-row {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  padding: 7px 4px 7px 6px;
  background: var(--surface);
  border: 1.5px solid var(--line);
  border-radius: 16px;
  box-shadow: 2px 2px 0 var(--shadow-color);
}

.item-row.picked {
  align-items: flex-start;
  background: color-mix(in srgb, var(--surface) 55%, var(--surface-2));
  box-shadow: none;
}

.check-btn {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 42px;
  height: 42px;
  padding: 0;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 12px;
}

.check-box {
  display: inline-grid;
  place-items: center;
  width: 25px;
  height: 25px;
  color: transparent;
  background: var(--surface-strong);
  border: 2px solid var(--line-strong);
  border-radius: 9px;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
}

.check-btn:hover .check-box {
  border-color: var(--sage-strong);
}

.check-btn[aria-pressed='true'] .check-box {
  color: var(--surface-strong);
  background: var(--sage-strong);
  border-color: var(--sage-strong);
}

.check-btn:disabled {
  cursor: default;
}

.check-btn:disabled:hover .check-box {
  border-color: var(--line-strong);
}

.check-btn[aria-pressed='true']:disabled:hover .check-box {
  border-color: var(--sage-strong);
}

.item-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  min-width: 0;
  padding: 8px 4px 4px;
}

.item-name {
  font-size: 0.95rem;
  font-weight: 500;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.item-row.picked .item-name {
  color: var(--ink-soft);
  text-decoration: line-through;
  text-decoration-thickness: 1.5px;
}

.item-body .chip {
  white-space: normal;
  text-align: left;
}

.item-action {
  width: 40px;
  height: 40px;
  border-radius: 11px;
}

.complete-area {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 4px;
}

.complete-area .btn {
  min-height: 50px;
  font-size: 0.98rem;
  border-radius: 16px;
  white-space: normal;
}

.complete-hint {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--ink-soft);
  text-align: center;
}

.closed-hint {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.55;
  color: var(--ink-soft);
  text-align: center;
}

.sheet-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

@media (max-width: 420px) {
  .detail-actions {
    flex-direction: column;
    gap: 4px;
  }

  .detail-actions .icon-btn {
    width: 40px;
    height: 40px;
  }
}

@media (min-width: 720px) {
  .detail-head {
    padding: 20px;
  }

  .item-row {
    gap: 6px;
    padding: 8px;
  }
}
</style>
