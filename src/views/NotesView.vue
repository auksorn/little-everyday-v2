<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import BaseSheet from '../components/BaseSheet.vue'
import { relativeTime } from '../lib/date'
import { MAX_NOTE_LENGTH } from '../domain/notes'
import type { Note } from '../types'
import { useNotesStore } from '../stores/notes'
import { useToastStore } from '../stores/toast'

const notes = useNotesStore()
const toast = useToastStore()

const draft = ref('')
const query = ref('')
const now = Date.now()

const trimmedQuery = computed(() => query.value.trim())
const filtered = computed(() => notes.search(query.value))
const canAdd = computed(() => draft.value.trim().length > 0)

function addNote(): void {
  if (!canAdd.value) return
  const note = notes.addNote(draft.value)
  if (note) {
    draft.value = ''
    toast.show('เพิ่มโน้ตแล้ว', { tone: 'success' })
  }
}

function clearSearch(): void {
  query.value = ''
}

/* ── edit sheet ──────────────────────────────────────────────────── */

const editing = ref<Note | null>(null)
const editText = ref('')
const canSave = computed(() => editText.value.trim().length > 0)

function openEdit(note: Note): void {
  editing.value = note
  editText.value = note.text
}

function closeEdit(): void {
  editing.value = null
}

function saveEdit(): void {
  const note = editing.value
  if (!note || !canSave.value) return
  const changed = notes.updateNote(note.id, editText.value)
  editing.value = null
  if (changed) toast.show('บันทึกแล้ว', { tone: 'success' })
}

function deleteNote(note: Note): void {
  const index = notes.notes.findIndex((entry) => entry.id === note.id)
  if (index === -1) return
  notes.removeNote(note.id)
  toast.show('ลบโน้ตแล้ว', {
    actionLabel: 'เลื่อนกลับ',
    onAction: () => notes.restoreNote(note, index),
  })
}

function preview(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > 22 ? `${flat.slice(0, 22)}…` : flat
}
</script>

<template>
  <div class="page">
    <header class="page-head">
      <div class="page-head-text">
        <p class="eyebrow"><AppIcon name="notes" :size="15" /> ความคิดเล็ก ๆ</p>
        <h1 class="page-title">โน้ต</h1>
        <p class="page-sub">จดอะไรก็ได้ก่อนจะลืม — เบอร์โทร รายการโปรด หรือความคิดตอนดึก</p>
      </div>
    </header>

    <form class="composer card" @submit.prevent="addNote">
      <label class="sr-only" for="note-draft">เขียนโน้ตใหม่</label>
      <textarea
        id="note-draft"
        v-model="draft"
        class="textarea composer-textarea"
        rows="3"
        :maxlength="MAX_NOTE_LENGTH"
        placeholder="เขียนอะไรสักหน่อย..."
        @keydown.ctrl.enter.prevent="addNote"
        @keydown.meta.enter.prevent="addNote"
      />
      <div class="composer-foot">
        <span class="counter">{{ draft.length }}/{{ MAX_NOTE_LENGTH }}</span>
        <button type="submit" class="btn btn-primary" :disabled="!canAdd">
          <AppIcon name="plus" :size="18" />
          <span>เพิ่มโน้ต</span>
        </button>
      </div>
    </form>

    <div v-if="notes.notes.length > 0" class="search-box">
      <AppIcon name="search" :size="18" class="search-icon" />
      <label class="sr-only" for="note-search">ค้นหาโน้ต</label>
      <input
        id="note-search"
        v-model="query"
        class="input search-input"
        type="text"
        inputmode="search"
        enterkeyhint="search"
        placeholder="ค้นหาโน้ต..."
        autocomplete="off"
      />
      <button
        v-if="query"
        type="button"
        class="icon-btn search-clear"
        aria-label="ล้างคำค้นหา"
        @click="clearSearch"
      >
        <AppIcon name="close" :size="17" />
      </button>
    </div>

    <section class="stack" aria-labelledby="notes-list-title">
      <div class="section-head">
        <h2 id="notes-list-title" class="section-title">
          {{ trimmedQuery ? 'ผลการค้นหา' : 'โน้ตทั้งหมด' }}
          <span class="count-pill">{{ filtered.length }}</span>
        </h2>
        <button
          v-if="trimmedQuery"
          type="button"
          class="btn btn-plain btn-sm"
          @click="clearSearch"
        >
          ล้างคำค้นหา
        </button>
      </div>

      <ul v-if="filtered.length > 0" class="notes-grid">
        <li v-for="note in filtered" :key="note.id" class="note-card">
          <p class="note-text">{{ note.text }}</p>
          <div class="note-foot">
            <span class="note-time">{{ relativeTime(note.updatedAt, now) }}</span>
            <div class="note-actions">
              <button
                type="button"
                class="icon-btn note-action"
                :aria-label="`แก้ไขโน้ต: ${preview(note.text)}`"
                @click="openEdit(note)"
              >
                <AppIcon name="edit" :size="17" />
              </button>
              <button
                type="button"
                class="icon-btn note-action danger"
                :aria-label="`ลบโน้ต: ${preview(note.text)}`"
                @click="deleteNote(note)"
              >
                <AppIcon name="trash" :size="17" />
              </button>
            </div>
          </div>
        </li>
      </ul>

      <div v-else-if="notes.notes.length === 0" class="empty">
        <span class="empty-emoji" aria-hidden="true">🗒️</span>
        <h3 class="empty-title">ยังไม่มีโน้ต</h3>
        <p class="empty-text">
          ลองพิมพ์ความคิดแรกไว้ในช่องด้านบน — สั้นหรือยาวก็ได้ ไม่มีใครอ่านนอกจากคุณ
        </p>
      </div>

      <div v-else class="empty">
        <span class="empty-emoji" aria-hidden="true">🔍</span>
        <h3 class="empty-title">ไม่พบโน้ตที่ค้นหา</h3>
        <p class="empty-text">ลองใช้คำอื่น หรือล้างคำค้นหาเพื่อดูโน้ตทั้งหมด</p>
        <button type="button" class="btn btn-ghost" @click="clearSearch">
          ล้างคำค้นหา
        </button>
      </div>
    </section>

    <BaseSheet :open="editing !== null" title="แก้ไขโน้ต" @close="closeEdit">
      <form class="sheet-form" novalidate @submit.prevent="saveEdit">
        <div class="field">
          <label class="field-label" for="edit-note-text">ข้อความในโน้ต</label>
          <textarea
            id="edit-note-text"
            v-model="editText"
            class="textarea"
            rows="7"
            :maxlength="MAX_NOTE_LENGTH"
          />
          <p class="field-hint">{{ editText.length }}/{{ MAX_NOTE_LENGTH }}</p>
        </div>
        <div class="sheet-actions">
          <button type="button" class="btn btn-ghost" @click="closeEdit">ยกเลิก</button>
          <button type="submit" class="btn btn-primary" :disabled="!canSave">บันทึก</button>
        </div>
      </form>
    </BaseSheet>
  </div>
</template>

<style scoped>
.composer {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
}

.composer-textarea {
  min-height: 88px;
  line-height: 1.65;
}

.composer-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.counter {
  padding-left: 2px;
  font-size: 0.76rem;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
}

.search-box {
  position: relative;
}

.search-icon {
  position: absolute;
  top: 50%;
  left: 13px;
  color: var(--ink-faint);
  pointer-events: none;
  transform: translateY(-50%);
}

.search-input {
  padding-right: 48px;
  padding-left: 40px;
}

.search-clear {
  position: absolute;
  top: 50%;
  right: 3px;
  width: 40px;
  height: 40px;
  transform: translateY(-50%);
}

.notes-grid {
  display: grid;
  gap: 11px;
  padding: 0;
  margin: 0;
  list-style: none;
}

@media (min-width: 760px) {
  .notes-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 14px;
    align-items: start;
  }
}

.note-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 14px 8px;
  background: var(--surface);
  border: 1.5px solid var(--line);
  border-radius: 17px;
  box-shadow: 2px 2px 0 var(--shadow-color);
}

.note-text {
  margin: 0;
  font-size: 0.95rem;
  line-height: 1.68;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.note-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
}

.note-time {
  font-size: 0.75rem;
  line-height: 1.4;
  color: var(--ink-faint);
}

.note-actions {
  display: flex;
  flex: none;
  gap: 2px;
}

.note-action {
  width: 38px;
  height: 38px;
  border-radius: 10px;
}

.sheet-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.sheet-form .field-hint {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
