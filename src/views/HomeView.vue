<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '../components/AppIcon.vue'
import type { IconName } from '../components/icons'
import { formatThaiDate, greeting, relativeTime, thaiDate } from '../lib/date'
import { formatBaht } from '../lib/share'
import { useNotesStore } from '../stores/notes'
import { useShoppingStore } from '../stores/shopping'
import { useTasksStore } from '../stores/tasks'

interface QuickAction {
  href: string
  label: string
  hint: string
  emoji: string
}

const shopping = useShoppingStore()
const tasks = useTasksStore()
const notes = useNotesStore()

const now = new Date()

const next = computed(() => tasks.nextDue(now))
const spend = computed(() => shopping.spend(now))
const recentNotes = computed(() => notes.sortedNotes.slice(0, 2))

const isEmpty = computed(
  () =>
    shopping.lists.length === 0 && tasks.goals.length === 0 && notes.notes.length === 0,
)

const summaryLine = computed(() => {
  const parts: string[] = []
  if (shopping.summary.pendingItems > 0) parts.push(`ของรอหยิบ ${shopping.summary.pendingItems} อย่าง`)
  if (tasks.summary.pendingTodos > 0) parts.push(`งานค้าง ${tasks.summary.pendingTodos} ขั้น`)
  if (notes.notes.length > 0) parts.push(`โน้ต ${notes.notes.length} เรื่อง`)
  return parts.length > 0
    ? parts.join(' · ')
    : 'สมุดยังว่างอยู่ — เริ่มจดเรื่องแรกของวันนี้ได้เลย'
})

const nextDateParts = computed(() => {
  const dueDate = next.value?.todo.dueDate
  if (!dueDate) return { day: '', month: '' }
  const [day = '', month = ''] = formatThaiDate(dueDate).split(' ')
  return { day, month }
})

const tiles = computed<
  Array<{
    href: string
    tone: string
    emoji: string
    label: string
    lines: string[]
    wide?: boolean
  }>
>(() => [
  {
    href: '#/shopping',
    tone: 'tone-sage',
    emoji: '🛒',
    label: 'ซื้อของ',
    lines:
      shopping.summary.activeLists > 0
        ? [`${shopping.summary.activeLists} รายการ`, `รอหยิบ ${shopping.summary.pendingItems} อย่าง`]
        : ['ยังไม่มีรายการ'],
  },
  {
    href: '#/tasks',
    tone: 'tone-peach',
    emoji: '🎯',
    label: 'งาน',
    lines:
      tasks.summary.activeGoals > 0
        ? [`${tasks.summary.activeGoals} เป้าหมาย`, `ค้าง ${tasks.summary.pendingTodos} ขั้น`]
        : ['ยังไม่มีเป้าหมาย'],
  },
  {
    href: '#/notes',
    tone: 'tone-butter',
    emoji: '📝',
    label: 'โน้ต',
    lines: [notes.notes.length > 0 ? `${notes.notes.length} เรื่องที่จดไว้` : 'ยังไม่มีโน้ต'],
    wide: true,
  },
])

const quickActions: QuickAction[] = [
  {
    href: '#/shopping',
    label: 'เริ่มรายการซื้อของ',
    hint: 'จดของที่ต้องซื้อก่อนออกจากบ้าน',
    emoji: '🛒',
  },
  {
    href: '#/tasks',
    label: 'ตั้งเป้าหมายแรก',
    hint: 'แบ่งเรื่องใหญ่เป็นขั้นเล็ก ๆ',
    emoji: '🎯',
  },
  {
    href: '#/notes',
    label: 'จดโน้ตสักเรื่อง',
    hint: 'ความคิดดี ๆ ที่ไม่อยากลืม',
    emoji: '📝',
  },
]

const tileIcons: Record<string, IconName> = {
  '#/shopping': 'cart',
  '#/tasks': 'tasks',
  '#/notes': 'notes',
}
</script>

<template>
  <div class="page home">
    <section class="hero" aria-labelledby="home-greeting">
      <p class="hero-date">
        <AppIcon name="calendar" :size="15" />
        <span>{{ thaiDate(now) }}</span>
      </p>
      <h1 id="home-greeting" class="hero-title">
        <span class="hero-highlight">{{ greeting(now) }}</span>
      </h1>
      <p class="hero-sub">{{ summaryLine }}</p>
    </section>

    <section v-if="!isEmpty" class="stack" aria-label="ภาพรวมวันนี้">
      <a
        v-if="next"
        class="next-card card"
        :href="`#/tasks/${next.goal.id}`"
      >
        <span class="next-date" :class="{ overdue: next.due.state === 'overdue' }" aria-hidden="true">
          <span class="next-day">{{ nextDateParts.day }}</span>
          <span class="next-month">{{ nextDateParts.month }}</span>
        </span>
        <span class="next-body">
          <span class="eyebrow">เรื่องถัดไป</span>
          <span class="next-title">{{ next.goal.emoji }} {{ next.todo.text }}</span>
          <span class="next-meta">
            <span class="chip" :class="`chip-${next.due.state}`">
              <AppIcon name="clock" :size="13" />
              {{ next.due.label }}
            </span>
            <span class="faint next-goal">ในเป้าหมาย {{ next.goal.title }}</span>
          </span>
        </span>
        <AppIcon name="chevron" :size="18" class="next-arrow" />
      </a>

      <div class="tiles">
        <a
          v-for="tile in tiles"
          :key="tile.href"
          class="tile"
          :class="[tile.tone, { 'tile-wide': tile.wide }]"
          :href="tile.href"
        >
          <span class="tile-sticker" aria-hidden="true">{{ tile.emoji }}</span>
          <span class="tile-body">
            <span class="tile-name">{{ tile.label }}</span>
            <span class="tile-stat">
              <span v-for="(line, index) in tile.lines" :key="index">{{ line }}</span>
            </span>
          </span>
          <span class="tile-go" aria-hidden="true">
            <AppIcon :name="tileIcons[tile.href] ?? 'chevron'" :size="18" />
          </span>
        </a>
      </div>

      <div v-if="spend.listCount > 0" class="ledger">
        <span class="ledger-icon" aria-hidden="true"><AppIcon name="notes" :size="18" /></span>
        <p class="ledger-text">
          <span class="faint">{{ spend.label }} · ซื้อครบ {{ spend.listCount }} รายการ</span>
          <strong class="ledger-amount">฿{{ formatBaht(spend.total) }}</strong>
        </p>
        <a class="ledger-link" href="#/shopping">ดูประวัติ</a>
      </div>
    </section>

    <section v-if="isEmpty" class="welcome card" aria-labelledby="welcome-title">
      <span class="welcome-sticker" aria-hidden="true">🌱</span>
      <h2 id="welcome-title" class="welcome-title">สมุดเล่มนี้ยังว่างอยู่</h2>
      <p class="welcome-text">
        เก็บเรื่องเล็ก ๆ ของวันไว้ที่นี่ — ของที่ต้องซื้อ เป้าหมายเล็ก ๆ และโน้ตที่ไม่อยากลืม
        ข้อมูลอยู่ในเครื่องคุณเท่านั้น
      </p>
      <ul class="welcome-actions">
        <li v-for="action in quickActions" :key="action.href">
          <a class="welcome-action" :href="action.href">
            <span class="welcome-action-emoji" aria-hidden="true">{{ action.emoji }}</span>
            <span class="welcome-action-text">
              <span class="welcome-action-label">{{ action.label }}</span>
              <span class="welcome-action-hint">{{ action.hint }}</span>
            </span>
            <AppIcon name="chevron" :size="17" />
          </a>
        </li>
      </ul>
    </section>

    <section v-if="!isEmpty && recentNotes.length > 0" class="recent" aria-labelledby="recent-title">
      <div class="section-head">
        <h2 id="recent-title" class="section-title">โน้ตล่าสุด</h2>
        <a class="recent-all" href="#/notes">ดูทั้งหมด</a>
      </div>
      <ul class="recent-list">
        <li v-for="note in recentNotes" :key="note.id">
          <a class="recent-note" href="#/notes">
            <span class="recent-note-text">{{ note.text }}</span>
            <span class="faint recent-note-time">{{ relativeTime(note.updatedAt, now.getTime()) }}</span>
          </a>
        </li>
      </ul>
    </section>

    <p v-if="!isEmpty" class="privacy-note">
      <AppIcon name="leaf" :size="14" />
      <span>ทุกอย่างถูกเก็บไว้ในเครื่องนี้ ไม่มีบัญชีและไม่มีเซิร์ฟเวอร์</span>
    </p>
  </div>
</template>

<style scoped>
.home {
  gap: 24px;
}

.hero {
  padding-top: 6px;
}

.hero-date {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  padding: 4px 11px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--ink-soft);
  background: var(--surface);
  border: 1.5px solid var(--line);
  border-radius: 999px;
}

.hero-title {
  margin: 12px 0 0;
  font-family: var(--font-display);
  font-size: clamp(2.05rem, 7.4vw, 3.05rem);
  font-weight: 600;
  line-height: 1.16;
  letter-spacing: -0.022em;
}

.hero-highlight {
  padding: 0 3px;
  background-image: linear-gradient(transparent 64%, var(--accent-soft) 64%);
  background-repeat: no-repeat;
  background-size: 100% 100%;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}

.hero-sub {
  max-width: 48ch;
  margin: 10px 0 0;
  font-size: 0.95rem;
  line-height: 1.6;
  color: var(--ink-soft);
}

.next-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 14px 14px 12px;
  color: var(--ink);
  text-decoration: none;
  transition:
    transform 0.16s ease,
    box-shadow 0.16s ease;
}

.next-card:hover {
  box-shadow: 4px 4px 0 var(--shadow-color);
  transform: translate(-1px, -1px);
}

.next-date {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 58px;
  height: 62px;
  color: var(--ink);
  background: var(--accent-soft);
  border: 1.5px solid color-mix(in srgb, var(--accent) 45%, transparent);
  border-radius: 15px;
}

.next-date.overdue {
  background: var(--danger-soft);
  border-color: color-mix(in srgb, var(--danger-bg) 45%, transparent);
}

.next-day {
  font-family: var(--font-display);
  font-size: 1.58rem;
  font-weight: 600;
  line-height: 1.05;
}

.next-month {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--ink-soft);
}

.next-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.next-title {
  font-family: var(--font-display);
  font-size: 1.04rem;
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.next-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  margin-top: 2px;
}

.next-goal {
  font-size: 0.8rem;
}

.next-arrow {
  flex: none;
  color: var(--ink-faint);
}

.tiles {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.tile {
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 92px;
  padding: 14px 13px;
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

.tile:hover {
  box-shadow: 4px 4px 0 var(--shadow-color);
  transform: translate(-1px, -1px);
}

.tile-wide {
  grid-column: 1 / -1;
  min-height: 82px;
}

.tile-sticker {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  font-size: 1.42rem;
  line-height: 1;
  background: var(--tone-chip);
  border-radius: 14px;
}

.tile-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.tile-name {
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.3;
}

.tile-stat {
  display: flex;
  flex-direction: column;
  font-size: 0.8rem;
  line-height: 1.45;
  color: var(--ink-soft);
}

.tile-go {
  display: none;
  flex: none;
  place-items: center;
  width: 30px;
  height: 30px;
  color: var(--ink-soft);
  background: var(--tone-chip);
  border-radius: 50%;
}

.ledger {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: var(--surface);
  border: 1.5px dashed var(--line-strong);
  border-radius: 16px;
}

.ledger-icon {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 36px;
  height: 36px;
  color: var(--sage-strong);
  background: var(--sage-soft);
  border-radius: 11px;
}

.ledger-text {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 10px;
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.4;
}

.ledger-amount {
  font-family: var(--font-display);
  font-size: 1.04rem;
  font-weight: 600;
  color: var(--ink);
}

.ledger-link {
  flex: none;
  padding: 6px 8px;
  font-size: 0.82rem;
  font-weight: 600;
  text-decoration: none;
  border-radius: 10px;
}

.ledger-link:hover {
  background: var(--accent-softer);
}

.welcome {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  padding: 22px 18px;
  background: color-mix(in srgb, var(--surface) 84%, var(--sage-soft));
  border-color: var(--line-strong);
}

.welcome-sticker {
  font-size: 2rem;
  line-height: 1.1;
}

.welcome-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.32rem;
  font-weight: 600;
  line-height: 1.3;
}

.welcome-text {
  max-width: 46ch;
  margin: 0;
  font-size: 0.92rem;
  line-height: 1.65;
  color: var(--ink-soft);
}

.welcome-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  padding: 0;
  margin: 8px 0 0;
  list-style: none;
}

.welcome-action {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  color: var(--ink);
  text-decoration: none;
  background: var(--surface);
  border: 1.5px solid var(--line);
  border-radius: 15px;
  transition:
    border-color 0.15s ease,
    transform 0.15s ease;
}

.welcome-action:hover {
  border-color: var(--outline);
  transform: translateX(2px);
}

.welcome-action-emoji {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 40px;
  height: 40px;
  font-size: 1.25rem;
  background: var(--surface-2);
  border-radius: 12px;
}

.welcome-action-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.welcome-action-label {
  font-family: var(--font-display);
  font-size: 0.96rem;
  font-weight: 600;
  line-height: 1.35;
}

.welcome-action-hint {
  font-size: 0.78rem;
  line-height: 1.45;
  color: var(--ink-soft);
}

.welcome-action .app-icon {
  color: var(--ink-faint);
}

.recent {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.recent-all {
  padding: 4px 8px;
  font-size: 0.84rem;
  font-weight: 600;
  text-decoration: none;
  border-radius: 8px;
}

.recent-list {
  display: grid;
  gap: 9px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.recent-note {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 14px;
  color: var(--ink);
  text-decoration: none;
  background: var(--surface);
  border: 1.5px solid var(--line);
  border-radius: 15px;
}

.recent-note:hover {
  border-color: var(--line-strong);
}

.recent-note-text {
  display: -webkit-box;
  flex: 1;
  overflow: hidden;
  font-size: 0.92rem;
  line-height: 1.55;
  white-space: pre-wrap;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.recent-note-time {
  flex: none;
  padding-top: 2px;
  font-size: 0.74rem;
  white-space: nowrap;
}

.privacy-note {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin: 2px 0 0;
  font-size: 0.78rem;
  line-height: 1.5;
  color: var(--ink-faint);
  text-align: center;
}

@media (min-width: 720px) {
  .tiles {
    grid-template-columns: repeat(3, 1fr);
  }

  .tile-wide {
    grid-column: auto;
    min-height: 92px;
  }

  .tile-go {
    display: inline-grid;
  }

  .tile-sticker {
    width: 48px;
    height: 48px;
    font-size: 1.55rem;
  }

  .tile-body {
    gap: 3px;
  }

  .welcome {
    padding: 28px 26px;
  }

  .welcome-actions {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    margin-top: 12px;
  }

  .welcome-action {
    align-items: flex-start;
    height: 100%;
  }

  .welcome-action .app-icon {
    display: none;
  }

  .recent-list {
    grid-template-columns: repeat(2, 1fr);
  }
}

</style>
