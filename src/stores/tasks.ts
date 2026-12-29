import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Goal } from '../types'
import { readJson, STORAGE_KEYS, writeJson } from '../lib/storage'
import {
  addTodo as addTodoToList,
  clearDoneTodos,
  completeGoal as completeGoalInList,
  createGoal,
  deleteGoal,
  goalStats,
  nextDueTodo,
  removeTodo as removeTodoFromList,
  reopenGoal,
  sanitizeGoals,
  taskSummary,
  toggleTodo as toggleTodoInList,
  updateGoalMeta as updateGoalMetaInList,
  updateTodo as updateTodoInList,
  type GoalMetaPatch,
  type NewGoalInput,
  type TodoPatch,
} from '../domain/tasks'
import { markStorageFailure } from './storageStatus'

function loadGoals(): Goal[] {
  const raw = readJson(STORAGE_KEYS.tasks)
  return Array.isArray(raw) ? sanitizeGoals(raw) : []
}

export const useTasksStore = defineStore('tasks', () => {
  const goals = ref<Goal[]>(loadGoals())

  function persist(next: Goal[]): void {
    if (!writeJson(STORAGE_KEYS.tasks, next)) markStorageFailure()
  }

  function commit(next: Goal[]): Goal[] {
    goals.value = next
    persist(next)
    return next
  }

  const activeGoals = computed(() =>
    goals.value
      .filter((goal) => goal.completedAt === null)
      .slice()
      .sort((a, b) => b.createdAt - a.createdAt),
  )

  const historyGoals = computed(() =>
    goals.value
      .filter((goal) => goal.completedAt !== null)
      .slice()
      .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
  )

  const summary = computed(() => taskSummary(goals.value))

  function nextDue(now: Date = new Date()) {
    return nextDueTodo(goals.value, now)
  }

  function stats(goal: Goal) {
    return goalStats(goal)
  }

  function getGoal(goalId: string): Goal | undefined {
    return goals.value.find((goal) => goal.id === goalId)
  }

  function addGoal(input: NewGoalInput): Goal {
    const goal = createGoal(input)
    commit([...goals.value, goal])
    return goal
  }

  function updateGoalMeta(goalId: string, patch: GoalMetaPatch): void {
    const next = updateGoalMetaInList(goals.value, goalId, patch)
    if (next !== goals.value) commit(next)
  }

  function removeGoal(goalId: string): void {
    const next = deleteGoal(goals.value, goalId)
    if (next !== goals.value) commit(next)
  }

  function addTodo(goalId: string, text: string, dueDate: string | null = null): boolean {
    const next = addTodoToList(goals.value, goalId, text, dueDate)
    if (next === goals.value) return false
    commit(next)
    return true
  }

  function toggleTodo(goalId: string, todoId: string): void {
    const next = toggleTodoInList(goals.value, goalId, todoId)
    if (next !== goals.value) commit(next)
  }

  function updateTodo(goalId: string, todoId: string, patch: TodoPatch): void {
    const next = updateTodoInList(goals.value, goalId, todoId, patch)
    if (next !== goals.value) commit(next)
  }

  function removeTodo(goalId: string, todoId: string): void {
    const next = removeTodoFromList(goals.value, goalId, todoId)
    if (next !== goals.value) commit(next)
  }

  function clearDone(goalId: string): void {
    const next = clearDoneTodos(goals.value, goalId)
    if (next !== goals.value) commit(next)
  }

  function completeGoal(goalId: string): boolean {
    const next = completeGoalInList(goals.value, goalId)
    if (next === goals.value) return false
    commit(next)
    return true
  }

  function reopenGoalById(goalId: string): void {
    const next = reopenGoal(goals.value, goalId)
    if (next !== goals.value) commit(next)
  }

  function restoreSnapshot(snapshot: readonly Goal[]): void {
    commit(sanitizeGoals(snapshot))
  }

  function replaceAll(next: readonly Goal[]): void {
    commit(sanitizeGoals(next))
  }

  return {
    goals,
    activeGoals,
    historyGoals,
    summary,
    nextDue,
    stats,
    getGoal,
    addGoal,
    updateGoalMeta,
    removeGoal,
    addTodo,
    toggleTodo,
    updateTodo,
    removeTodo,
    clearDone,
    completeGoal,
    reopenGoal: reopenGoalById,
    restoreSnapshot,
    replaceAll,
  }
})
