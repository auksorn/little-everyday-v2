import type { Goal, Note, Settings, ShoppingItem, ShoppingList, Todo } from '../types'
import { sanitizeNotes } from '../domain/notes'
import {
  createShoppingList,
  sanitizeShoppingItem,
  sanitizeShoppingLists,
} from '../domain/shopping'
import { createGoal, sanitizeGoals, sanitizeTodo } from '../domain/tasks'
import { sanitizeSettings } from './themes'

/** localStorage keys used by little-everyday v1 (shared origin on auksorn.github.io). */
export const LEGACY_V1_KEYS = {
  shopping: 'khong-jod.shopping.v2',
  tasks: 'khong-jod.tasks.v2',
  notes: 'khong-jod.notes.v1',
  settings: 'khong-jod.settings.v1',
  shoppingV1: 'khong-jod.shopping.v1',
  tasksV1: 'khong-jod.tasks.v1',
} as const

export type LegacyKeyReader = (key: string) => unknown

export interface LegacyImport {
  shopping: ShoppingList[]
  tasks: Goal[]
  notes: Note[]
  settings: Settings
  hasData: boolean
  summary: {
    lists: number
    goals: number
    notes: number
  }
}

export function importLegacyV1(
  read: LegacyKeyReader,
  now: number = Date.now(),
): LegacyImport {
  const rawShopping = read(LEGACY_V1_KEYS.shopping)
  let shopping = sanitizeShoppingLists(rawShopping, now)

  if (!Array.isArray(rawShopping)) {
    const legacyItems = read(LEGACY_V1_KEYS.shoppingV1)
    if (Array.isArray(legacyItems)) {
      const items = legacyItems
        .map((item) => sanitizeShoppingItem(item, now))
        .filter((item): item is ShoppingItem => item !== null)
      if (items.length > 0) {
        shopping = [{ ...createShoppingList({ name: 'ซื้อของ' }, now), items }]
      }
    }
  }

  const rawTasks = read(LEGACY_V1_KEYS.tasks)
  let tasks = sanitizeGoals(rawTasks, now)

  if (!Array.isArray(rawTasks)) {
    const legacyTodos = read(LEGACY_V1_KEYS.tasksV1)
    if (Array.isArray(legacyTodos)) {
      const todos = legacyTodos
        .map((todo) => sanitizeTodo(todo, now))
        .filter((todo): todo is Todo => todo !== null)
      if (todos.length > 0) {
        tasks = [{ ...createGoal({ title: 'งานวันนี้' }, now), todos }]
      }
    }
  }

  const notes = sanitizeNotes(read(LEGACY_V1_KEYS.notes), now)
  const settings = sanitizeSettings(read(LEGACY_V1_KEYS.settings))

  const summary = {
    lists: shopping.length,
    goals: tasks.length,
    notes: notes.length,
  }

  return {
    shopping,
    tasks,
    notes,
    settings,
    hasData: summary.lists + summary.goals + summary.notes > 0,
    summary,
  }
}
