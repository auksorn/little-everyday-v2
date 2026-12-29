import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { ShoppingList, Tone } from '../types'
import { readJson, STORAGE_KEYS, writeJson } from '../lib/storage'
import {
  addShoppingItem,
  clearPickedItems,
  completeShoppingList,
  createShoppingList,
  deleteShoppingList,
  monthlySpend,
  removeShoppingItem,
  reopenShoppingList,
  restoreShoppingItems,
  restoreShoppingList,
  sanitizeShoppingItem,
  sanitizeShoppingList,
  sanitizeShoppingLists,
  shoppingSummary,
  toggleShoppingItem,
  updateShoppingItem,
  updateShoppingListMeta,
  type NewShoppingListInput,
  type ShoppingItemPatch,
  type ShoppingItemPlacement,
  type ShoppingListMetaPatch,
} from '../domain/shopping'
import { markStorageFailure } from './storageStatus'

function loadLists(): ShoppingList[] {
  const raw = readJson(STORAGE_KEYS.shopping)
  return Array.isArray(raw) ? sanitizeShoppingLists(raw) : []
}

export const useShoppingStore = defineStore('shopping', () => {
  const lists = ref<ShoppingList[]>(loadLists())
  // Track original loaded-at time so freshly sanitized records keep stable ids.
  const originalSnapshot = ref<ShoppingList[]>(lists.value)

  function persist(next: ShoppingList[]): void {
    if (!writeJson(STORAGE_KEYS.shopping, next)) markStorageFailure()
  }

  function commit(next: ShoppingList[]): ShoppingList[] {
    lists.value = next
    persist(next)
    return next
  }

  const activeLists = computed(() =>
    lists.value
      .filter((list) => list.completedAt === null)
      .slice()
      .sort((a, b) => b.createdAt - a.createdAt),
  )

  const historyLists = computed(() =>
    lists.value
      .filter((list) => list.completedAt !== null)
      .slice()
      .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
  )

  const summary = computed(() => shoppingSummary(lists.value))

  function spend(now: Date = new Date()) {
    return monthlySpend(lists.value, now)
  }

  function getList(listId: string): ShoppingList | undefined {
    return lists.value.find((list) => list.id === listId)
  }

  function addList(input: NewShoppingListInput): ShoppingList {
    const list = createShoppingList(input)
    commit([...lists.value, list])
    return list
  }

  function updateListMeta(listId: string, patch: ShoppingListMetaPatch): void {
    const next = updateShoppingListMeta(lists.value, listId, patch)
    if (next !== lists.value) commit(next)
  }

  function removeList(listId: string): void {
    const next = deleteShoppingList(lists.value, listId)
    if (next !== lists.value) commit(next)
  }

  function addItem(listId: string, name: string): boolean {
    const next = addShoppingItem(lists.value, listId, name)
    if (next === lists.value) return false
    commit(next)
    return true
  }

  function toggleItem(listId: string, itemId: string): void {
    const next = toggleShoppingItem(lists.value, listId, itemId)
    if (next !== lists.value) commit(next)
  }

  function updateItem(listId: string, itemId: string, patch: ShoppingItemPatch): void {
    const next = updateShoppingItem(lists.value, listId, itemId, patch)
    if (next !== lists.value) commit(next)
  }

  function removeItem(listId: string, itemId: string): void {
    const next = removeShoppingItem(lists.value, listId, itemId)
    if (next !== lists.value) commit(next)
  }

  function clearPicked(listId: string): void {
    const next = clearPickedItems(lists.value, listId)
    if (next !== lists.value) commit(next)
  }

  function completeList(listId: string): boolean {
    const next = completeShoppingList(lists.value, listId)
    if (next === lists.value) return false
    commit(next)
    return true
  }

  function reopenList(listId: string): void {
    const next = reopenShoppingList(lists.value, listId)
    if (next !== lists.value) commit(next)
  }

  /** Granular undo: re-insert removed items without reverting unrelated edits. */
  function restoreItems(listId: string, placements: readonly ShoppingItemPlacement[]): void {
    const clean = placements
      .map((placement) => {
        const item = sanitizeShoppingItem(placement.item)
        return item ? { item, index: placement.index } : null
      })
      .filter((entry): entry is ShoppingItemPlacement => entry !== null)
    if (clean.length === 0) return
    const next = restoreShoppingItems(lists.value, listId, clean)
    if (next !== lists.value) commit(next)
  }

  /** Granular undo: re-insert a removed list at its original position. */
  function restoreList(list: ShoppingList, index = -1): void {
    const clean = sanitizeShoppingList(list)
    if (!clean) return
    const next = restoreShoppingList(lists.value, clean, index)
    if (next !== lists.value) commit(next)
  }

  function restoreSnapshot(snapshot: readonly ShoppingList[]): void {
    commit(sanitizeShoppingLists(snapshot))
  }

  function replaceAll(next: readonly ShoppingList[]): void {
    commit(sanitizeShoppingLists(next))
  }

  return {
    lists,
    originalSnapshot,
    activeLists,
    historyLists,
    summary,
    spend,
    getList,
    addList,
    updateListMeta,
    removeList,
    addItem,
    toggleItem,
    updateItem,
    removeItem,
    clearPicked,
    completeList,
    reopenList,
    restoreItems,
    restoreList,
    restoreSnapshot,
    replaceAll,
  }
})

export type { Tone }
