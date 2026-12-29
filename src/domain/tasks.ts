import type { Goal, Todo } from '../types'
import { dueStatus, isValidDateString, type DueInfo } from '../lib/date'
import { guessGoalEmoji } from '../lib/emoji'
import { cleanText, finiteOr, isRecord, nonEmptyString } from '../lib/guards'
import { uid } from '../lib/id'

export const MAX_GOAL_TITLE = 40
export const MAX_TODO_LENGTH = 160

function cleanEmoji(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, 12) : null
}

function cleanDueDate(value: unknown): string | null {
  return isValidDateString(value) ? value : null
}

export function sanitizeTodo(raw: unknown, now: number = Date.now()): Todo | null {
  if (!isRecord(raw) || typeof raw.text !== 'string') return null
  const text = cleanText(raw.text, MAX_TODO_LENGTH)
  if (!text) return null

  const done = raw.done === true
  return {
    id: nonEmptyString(raw.id) ?? uid(),
    text,
    done,
    createdAt: finiteOr(raw.createdAt, now),
    doneAt: done ? finiteOr(raw.doneAt, now) : null,
    dueDate: cleanDueDate(raw.dueDate),
  }
}

export function sanitizeGoal(raw: unknown, now: number = Date.now()): Goal | null {
  if (!isRecord(raw) || typeof raw.title !== 'string') return null
  const title = cleanText(raw.title, MAX_GOAL_TITLE)
  if (!title) return null

  const todos = Array.isArray(raw.todos)
    ? raw.todos.map((todo) => sanitizeTodo(todo, now)).filter((todo): todo is Todo => todo !== null)
    : []

  return {
    id: nonEmptyString(raw.id) ?? uid(),
    title,
    emoji: cleanEmoji(raw.emoji) ?? guessGoalEmoji(title),
    createdAt: finiteOr(raw.createdAt, now),
    completedAt: raw.completedAt && Number.isFinite(Number(raw.completedAt)) ? Number(raw.completedAt) : null,
    dueDate: cleanDueDate(raw.dueDate),
    todos,
  }
}

export function sanitizeGoals(raw: unknown, now: number = Date.now()): Goal[] {
  if (!Array.isArray(raw)) return []
  return raw.map((goal) => sanitizeGoal(goal, now)).filter((goal): goal is Goal => goal !== null)
}

export interface NewGoalInput {
  title: string
  emoji?: string
  dueDate?: string | null
}

export function createGoal(input: NewGoalInput, now: number = Date.now()): Goal {
  const title = cleanText(input.title, MAX_GOAL_TITLE) || 'งานวันนี้'
  return {
    id: uid(),
    title,
    emoji: cleanEmoji(input.emoji) ?? guessGoalEmoji(title),
    createdAt: now,
    completedAt: null,
    dueDate: cleanDueDate(input.dueDate),
    todos: [],
  }
}

export function createTodo(
  text: string,
  dueDate: string | null = null,
  now: number = Date.now(),
): Todo | null {
  const clean = cleanText(text, MAX_TODO_LENGTH)
  if (!clean) return null
  return {
    id: uid(),
    text: clean,
    done: false,
    createdAt: now,
    doneAt: null,
    dueDate: cleanDueDate(dueDate),
  }
}

function replaceGoal(
  goals: readonly Goal[],
  goalId: string,
  update: (goal: Goal) => Goal,
): Goal[] {
  const index = goals.findIndex((goal) => goal.id === goalId)
  if (index === -1) return goals as Goal[]
  const current = goals[index]!
  const next = update(current)
  if (next === current) return goals as Goal[]
  const copy = goals.slice()
  copy[index] = next
  return copy
}

function replaceTodo(
  goals: readonly Goal[],
  goalId: string,
  todoId: string,
  update: (todo: Todo) => Todo | null,
): Goal[] {
  return replaceGoal(goals, goalId, (goal) => {
    const index = goal.todos.findIndex((todo) => todo.id === todoId)
    if (index === -1) return goal
    const current = goal.todos[index]!
    const next = update(current)
    if (!next || next === current) return goal
    const todos = goal.todos.slice()
    todos[index] = next
    return { ...goal, todos }
  })
}

export function addTodo(
  goals: readonly Goal[],
  goalId: string,
  text: string,
  dueDate: string | null = null,
  now: number = Date.now(),
): Goal[] {
  const todo = createTodo(text, dueDate, now)
  if (!todo) return goals as Goal[]
  return replaceGoal(goals, goalId, (goal) => ({ ...goal, todos: [...goal.todos, todo] }))
}

export function toggleTodo(
  goals: readonly Goal[],
  goalId: string,
  todoId: string,
  now: number = Date.now(),
): Goal[] {
  return replaceTodo(goals, goalId, todoId, (todo) => ({
    ...todo,
    done: !todo.done,
    doneAt: todo.done ? null : now,
  }))
}

export interface TodoPatch {
  text?: string
  dueDate?: string | null
}

export function updateTodo(
  goals: readonly Goal[],
  goalId: string,
  todoId: string,
  patch: TodoPatch,
): Goal[] {
  return replaceTodo(goals, goalId, todoId, (todo) => {
    const text = patch.text !== undefined ? cleanText(patch.text, MAX_TODO_LENGTH) || todo.text : todo.text
    let dueDate = todo.dueDate
    if (patch.dueDate !== undefined) {
      if (patch.dueDate === null) dueDate = null
      else if (isValidDateString(patch.dueDate)) dueDate = patch.dueDate
    }
    return { ...todo, text, dueDate }
  })
}

export function removeTodo(
  goals: readonly Goal[],
  goalId: string,
  todoId: string,
): Goal[] {
  return replaceGoal(goals, goalId, (goal) => {
    if (!goal.todos.some((todo) => todo.id === todoId)) return goal
    return { ...goal, todos: goal.todos.filter((todo) => todo.id !== todoId) }
  })
}

export function clearDoneTodos(goals: readonly Goal[], goalId: string): Goal[] {
  return replaceGoal(goals, goalId, (goal) => {
    if (!goal.todos.some((todo) => todo.done)) return goal
    return { ...goal, todos: goal.todos.filter((todo) => !todo.done) }
  })
}

export interface GoalMetaPatch {
  title?: string
  emoji?: string
  dueDate?: string | null
}

export function updateGoalMeta(
  goals: readonly Goal[],
  goalId: string,
  patch: GoalMetaPatch,
): Goal[] {
  return replaceGoal(goals, goalId, (goal) => {
    const title = patch.title !== undefined ? cleanText(patch.title, MAX_GOAL_TITLE) || goal.title : goal.title
    const emoji = patch.emoji !== undefined ? cleanEmoji(patch.emoji) ?? goal.emoji : goal.emoji
    let dueDate = goal.dueDate
    if (patch.dueDate !== undefined) {
      if (patch.dueDate === null) dueDate = null
      else if (isValidDateString(patch.dueDate)) dueDate = patch.dueDate
    }
    return { ...goal, title, emoji, dueDate }
  })
}

function isAllDone(goal: Goal): boolean {
  return goal.todos.length > 0 && goal.todos.every((todo) => todo.done)
}

export function completeGoal(
  goals: readonly Goal[],
  goalId: string,
  now: number = Date.now(),
): Goal[] {
  return replaceGoal(goals, goalId, (goal) => {
    if (goal.completedAt !== null || !isAllDone(goal)) return goal
    return { ...goal, completedAt: now }
  })
}

export function reopenGoal(goals: readonly Goal[], goalId: string): Goal[] {
  return replaceGoal(goals, goalId, (goal) => {
    if (goal.completedAt === null) return goal
    return { ...goal, completedAt: null }
  })
}

export function deleteGoal(goals: readonly Goal[], goalId: string): Goal[] {
  if (!goals.some((goal) => goal.id === goalId)) return goals as Goal[]
  return goals.filter((goal) => goal.id !== goalId)
}

export interface TodoPlacement {
  todo: Todo
  index: number
}

/** Re-inserts previously removed todos at their original positions (granular undo). */
export function restoreTodos(
  goals: readonly Goal[],
  goalId: string,
  placements: readonly TodoPlacement[],
): Goal[] {
  return replaceGoal(goals, goalId, (goal) => {
    let todos = goal.todos
    let changed = false
    const ordered = [...placements].sort((a, b) => a.index - b.index)
    for (const placement of ordered) {
      if (todos.some((existing) => existing.id === placement.todo.id)) continue
      if (!changed) {
        todos = todos.slice()
        changed = true
      }
      const at = placement.index < 0 || placement.index > todos.length ? todos.length : placement.index
      todos.splice(at, 0, placement.todo)
    }
    return changed ? { ...goal, todos } : goal
  })
}

export function restoreGoal(goals: readonly Goal[], goal: Goal, index = -1): Goal[] {
  if (goals.some((existing) => existing.id === goal.id)) return goals as Goal[]
  const copy = goals.slice()
  const at = index < 0 || index > copy.length ? copy.length : index
  copy.splice(at, 0, goal)
  return copy
}

export interface GoalStats {
  total: number
  done: number
  pending: number
  progress: number
}

export function goalStats(goal: Goal): GoalStats {
  const total = goal.todos.length
  let done = 0
  for (const todo of goal.todos) {
    if (todo.done) done += 1
  }
  return {
    total,
    done,
    pending: total - done,
    progress: total ? Math.round((done / total) * 100) : 0,
  }
}

export interface TaskSummary {
  activeGoals: number
  completedGoals: number
  pendingTodos: number
  doneTodos: number
}

export function taskSummary(goals: readonly Goal[]): TaskSummary {
  let activeGoals = 0
  let completedGoals = 0
  let pendingTodos = 0
  let doneTodos = 0

  for (const goal of goals) {
    if (goal.completedAt === null) {
      activeGoals += 1
      const stats = goalStats(goal)
      pendingTodos += stats.pending
      doneTodos += stats.done
    } else {
      completedGoals += 1
    }
  }

  return { activeGoals, completedGoals, pendingTodos, doneTodos }
}

export interface NextDueTodo {
  goal: Goal
  todo: Todo
  due: DueInfo
}

export function nextDueTodo(
  goals: readonly Goal[],
  now: Date = new Date(),
): NextDueTodo | null {
  const candidates: Array<{ goal: Goal; todo: Todo; due: DueInfo; dueDate: string }> = []

  for (const goal of goals) {
    if (goal.completedAt !== null) continue
    for (const todo of goal.todos) {
      if (todo.done || !todo.dueDate) continue
      const due = dueStatus(todo.dueDate, now)
      if (!due) continue
      candidates.push({ goal, todo, due, dueDate: todo.dueDate })
    }
  }

  candidates.sort((a, b) => {
    if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1
    return a.todo.createdAt - b.todo.createdAt
  })

  const first = candidates[0]
  if (!first) return null
  return { goal: first.goal, todo: first.todo, due: first.due }
}
