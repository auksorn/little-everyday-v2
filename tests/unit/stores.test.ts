import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { STORAGE_KEYS, readJson } from '../../src/lib/storage'
import { DEFAULT_SETTINGS } from '../../src/lib/themes'
import { useShoppingStore } from '../../src/stores/shopping'
import { useTasksStore } from '../../src/stores/tasks'
import { useNotesStore } from '../../src/stores/notes'
import { useSettingsStore } from '../../src/stores/settings'
import { useToastStore } from '../../src/stores/toast'

function freshPinia() {
  setActivePinia(createPinia())
}

beforeEach(() => {
  freshPinia()
  localStorage.clear()
  document.head.innerHTML = '<meta name="theme-color" content="#f3ecdf">'
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.removeAttribute('data-reduce-motion')
})

describe('shopping store', () => {
  it('adds a list and persists it immediately', () => {
    const store = useShoppingStore()
    expect(store.lists).toEqual([])

    const list = store.addList({ name: 'ของกิน' })
    expect(store.lists).toHaveLength(1)
    expect(store.activeLists).toHaveLength(1)
    expect(store.historyLists).toEqual([])
    expect(readJson(STORAGE_KEYS.shopping)).toEqual(store.lists)
    expect(list.id).toBeTruthy()
  })

  it('handles items, completion, history and undo snapshots', () => {
    const store = useShoppingStore()
    const list = store.addList({ name: 'ของกิน' })

    expect(store.addItem(list.id, '   ')).toBe(false)
    expect(store.addItem(list.id, 'นมสด')).toBe(true)
    expect(store.addItem(list.id, 'ไข่')).toBe(true)
    const [milk, egg] = store.lists[0]!.items
    expect(store.summary).toMatchObject({ pendingItems: 2, pickedItems: 0 })

    const beforePick = store.lists
    store.toggleItem(list.id, milk!.id)
    expect(store.lists[0]!.items[0]!.picked).toBe(true)

    store.updateItem(list.id, milk!.id, { qty: 2, unitPrice: 15 })
    expect(store.lists[0]!.items[0]).toMatchObject({ qty: 2, unitPrice: 15 })
    expect(store.summary).toMatchObject({ pendingItems: 1, pickedItems: 1 })

    expect(store.completeList(list.id)).toBe(false)
    store.toggleItem(list.id, egg!.id)
    expect(store.completeList(list.id)).toBe(true)
    expect(store.activeLists).toHaveLength(0)
    expect(store.historyLists).toHaveLength(1)
    expect(store.historyLists[0]!.completedAt).toBeTypeOf('number')

    store.restoreSnapshot(beforePick)
    expect(store.lists[0]!.completedAt).toBeNull()
    expect(store.lists[0]!.items).toHaveLength(2)

    store.toggleItem(list.id, store.lists[0]!.items[0]!.id)
    store.toggleItem(list.id, store.lists[0]!.items[1]!.id)
    expect(store.completeList(list.id)).toBe(true)
    expect(store.historyLists).toHaveLength(1)
    store.reopenList(list.id)
    expect(store.historyLists).toHaveLength(0)

    const beforeDelete = store.lists
    store.removeList(list.id)
    expect(store.lists).toEqual([])
    store.restoreSnapshot(beforeDelete)
    expect(store.lists).toHaveLength(1)

    store.clearPicked(list.id)
    expect(store.lists[0]!.items).toHaveLength(0)
    store.replaceAll([])
    expect(store.lists).toEqual([])
    expect(readJson(STORAGE_KEYS.shopping)).toEqual([])
  })

  it('reloads persisted data in a new store instance', () => {
    const store = useShoppingStore()
    const list = store.addList({ name: 'ของใช้' })
    store.addItem(list.id, 'สบู่')

    freshPinia()
    const reloaded = useShoppingStore()
    expect(reloaded.lists[0]?.name).toBe('ของใช้')
    expect(reloaded.lists[0]?.items[0]?.name).toBe('สบู่')
  })

  it('ignores malformed storage data', () => {
    localStorage.setItem(STORAGE_KEYS.shopping, '{"broken":true}')
    freshPinia()
    expect(useShoppingStore().lists).toEqual([])
  })
})

describe('tasks store', () => {
  it('manages goals and todos with persistence and undo', () => {
    const store = useTasksStore()
    expect(store.goals).toEqual([])

    const goal = store.addGoal({ title: 'งานบ้าน' })
    expect(store.addTodo(goal.id, '   ', null)).toBe(false)
    expect(store.addTodo(goal.id, 'ซักผ้า', '2026-12-30')).toBe(true)
    expect(store.addTodo(goal.id, 'ล้างจาน', null)).toBe(true)
    const [wash, dishes] = store.goals[0]!.todos
    expect(store.summary).toMatchObject({ pendingTodos: 2, doneTodos: 0 })

    store.toggleTodo(goal.id, wash!.id)
    expect(store.goals[0]!.todos[0]!.done).toBe(true)
    store.updateTodo(goal.id, wash!.id, { text: 'ซักผ้าสี', dueDate: null })
    expect(store.goals[0]!.todos[0]).toMatchObject({ text: 'ซักผ้าสี', dueDate: null })

    expect(store.completeGoal(goal.id)).toBe(false)
    store.updateGoalMeta(goal.id, { title: 'งานบ้าน недеนี้', emoji: '🧺' })
    expect(store.goals[0]).toMatchObject({ title: 'งานบ้าน недеนี้', emoji: '🧺' })

    const beforeClear = store.goals
    store.clearDone(goal.id)
    expect(store.goals[0]!.todos.map((todo) => todo.text)).toEqual(['ล้างจาน'])
    store.restoreSnapshot(beforeClear)
    expect(store.goals[0]!.todos).toHaveLength(2)

    store.toggleTodo(goal.id, dishes!.id)
    expect(store.completeGoal(goal.id)).toBe(true)
    expect(store.activeGoals).toHaveLength(0)
    expect(store.historyGoals).toHaveLength(1)

    store.reopenGoal(goal.id)
    expect(store.historyGoals).toHaveLength(0)

    store.removeTodo(goal.id, dishes!.id)
    expect(store.goals[0]!.todos).toHaveLength(1)

    store.removeGoal(goal.id)
    expect(store.goals).toEqual([])
    expect(readJson(STORAGE_KEYS.tasks)).toEqual([])
  })

  it('reloads tasks from storage', () => {
    const store = useTasksStore()
    store.addGoal({ title: 'อ่านหนังสือ' })

    freshPinia()
    expect(useTasksStore().goals[0]?.title).toBe('อ่านหนังสือ')
  })
})

describe('notes store', () => {
  it('adds, edits, removes and replaces notes', () => {
    const store = useNotesStore()
    expect(store.notes).toEqual([])
    expect(store.addNote('   ')).toBeNull()

    const note = store.addNote('  ซื้อนม ')
    expect(note?.text).toBe('ซื้อนม')
    expect(store.addNote('โทรหาที่บ้าน')).not.toBeNull()
    expect(store.sortedNotes).toHaveLength(2)

    expect(store.updateNote(note!.id, 'ซื้อนมจืด')).toBe(true)
    expect(store.notes.find((item) => item.id === note!.id)?.text).toBe('ซื้อนมจืด')
    expect(store.updateNote(note!.id, '   ')).toBe(false)
    expect(store.updateNote('missing', 'x')).toBe(false)

    const beforeDelete = store.notes
    const removed = store.removeNote(note!.id)
    expect(removed?.id).toBe(note!.id)
    expect(store.notes).toHaveLength(1)
    expect(store.removeNote('missing')).toBeNull()
    store.restoreSnapshot(beforeDelete)
    expect(store.notes).toHaveLength(2)

    store.replaceAll([])
    expect(store.notes).toEqual([])
    expect(readJson(STORAGE_KEYS.notes)).toEqual([])
  })

  it('reloads notes from storage', () => {
    useNotesStore().addNote('ความลับ')
    freshPinia()
    expect(useNotesStore().notes[0]?.text).toBe('ความลับ')
  })
})

describe('settings store', () => {
  it('applies theme and reduced motion to the document and persists', () => {
    const store = useSettingsStore()
    expect(store.settings).toEqual(DEFAULT_SETTINGS)
    expect(document.documentElement.dataset.theme).toBeUndefined()

    store.setTheme('night')
    expect(store.settings.theme).toBe('night')
    expect(document.documentElement.dataset.theme).toBe('night')
    expect(document.documentElement.style.colorScheme).toBe('dark')
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(
      '#121513',
    )
    expect(readJson(STORAGE_KEYS.settings)).toEqual({ theme: 'night', reduceMotion: false })

    store.setTheme('cream')
    expect(document.documentElement.dataset.theme).toBeUndefined()
    expect(document.documentElement.style.colorScheme).toBe('light')

    store.setReduceMotion(true)
    expect(document.documentElement.dataset.reduceMotion).toBe('true')
    store.setReduceMotion(false)
    expect(document.documentElement.dataset.reduceMotion).toBeUndefined()

    store.setTheme('bogus' as never)
    expect(store.settings.theme).toBe('cream')
  })

  it('replaces all settings and reloads from storage', () => {
    const store = useSettingsStore()
    store.replaceSettings({ theme: 'sky', reduceMotion: true })
    expect(store.settings).toEqual({ theme: 'sky', reduceMotion: true })
    expect(document.documentElement.dataset.reduceMotion).toBe('true')

    freshPinia()
    const reloaded = useSettingsStore()
    expect(reloaded.settings).toEqual({ theme: 'sky', reduceMotion: true })
  })
})

describe('toast store', () => {
  it('shows, runs actions and auto-dismisses', () => {
    vi.useFakeTimers()
    const store = useToastStore()
    const onAction = vi.fn()

    store.show('ลบแล้ว', { actionLabel: 'เลื่อนกลับ', onAction })
    expect(store.toast?.message).toBe('ลบแล้ว')
    expect(store.toast?.actionLabel).toBe('เลื่อนกลับ')

    store.runAction()
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(store.toast).toBeNull()

    store.show('บันทึกแล้ว')
    vi.advanceTimersByTime(3200)
    expect(store.toast).toBeNull()

    store.show('ลบแล้ว', { actionLabel: 'เลื่อนกลับ', onAction, duration: 5000 })
    vi.advanceTimersByTime(4000)
    expect(store.toast).not.toBeNull()
    store.dismiss()
    expect(store.toast).toBeNull()
  })
})
