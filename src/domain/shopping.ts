import type { ShoppingItem, ShoppingList, Tone } from '../types'
import { monthKey, monthLabel } from '../lib/date'
import { guessItemEmoji, guessListEmoji, toneFor } from '../lib/emoji'
import { cleanText, finiteOr, isRecord, nonEmptyString } from '../lib/guards'
import { uid } from '../lib/id'

export const MAX_LIST_NAME = 40
export const MAX_ITEM_NAME = 80

export const LIST_TONES: ReadonlyArray<{ key: Tone; label: string }> = [
  { key: 'sage', label: 'เซจ' },
  { key: 'peach', label: 'พีช' },
  { key: 'butter', label: 'เนย' },
  { key: 'sky', label: 'ฟ้า' },
  { key: 'lilac', label: 'ลาเวนเดอร์' },
  { key: 'rose', label: 'กุหลาบ' },
]

const TONE_SET = new Set<string>(LIST_TONES.map((tone) => tone.key))

export function isTone(value: unknown): value is Tone {
  return typeof value === 'string' && TONE_SET.has(value)
}

export function roundMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100
}

function cleanEmoji(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, 12) : null
}

export function sanitizeShoppingItem(raw: unknown, now: number = Date.now()): ShoppingItem | null {
  if (!isRecord(raw) || typeof raw.name !== 'string') return null
  const name = cleanText(raw.name, MAX_ITEM_NAME)
  if (!name) return null

  const picked = raw.picked === true
  const qtyNumber = Number(raw.qty)
  const priceNumber = Number(raw.unitPrice)

  return {
    id: nonEmptyString(raw.id) ?? uid(),
    name,
    emoji: cleanEmoji(raw.emoji) ?? guessItemEmoji(name),
    picked,
    qty: Number.isFinite(qtyNumber) ? Math.max(1, Math.round(qtyNumber)) : 1,
    unitPrice: Number.isFinite(priceNumber) ? Math.max(0, roundMoney(priceNumber)) : 0,
    createdAt: finiteOr(raw.createdAt, now),
    pickedAt: picked ? finiteOr(raw.pickedAt, now) : null,
  }
}

export function sanitizeShoppingList(raw: unknown, now: number = Date.now()): ShoppingList | null {
  if (!isRecord(raw) || typeof raw.name !== 'string') return null
  const name = cleanText(raw.name, MAX_LIST_NAME)
  if (!name) return null

  const tone = isTone(raw.tone) ? raw.tone : isTone(raw.color) ? raw.color : toneFor(name)
  const items = Array.isArray(raw.items)
    ? raw.items.map((item) => sanitizeShoppingItem(item, now)).filter((item): item is ShoppingItem => item !== null)
    : []

  return {
    id: nonEmptyString(raw.id) ?? uid(),
    name,
    emoji: cleanEmoji(raw.emoji) ?? guessListEmoji(name),
    tone,
    createdAt: finiteOr(raw.createdAt, now),
    completedAt: raw.completedAt && Number.isFinite(Number(raw.completedAt)) ? Number(raw.completedAt) : null,
    items,
  }
}

export function sanitizeShoppingLists(raw: unknown, now: number = Date.now()): ShoppingList[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((list) => sanitizeShoppingList(list, now))
    .filter((list): list is ShoppingList => list !== null)
}

export interface NewShoppingListInput {
  name: string
  emoji?: string
  tone?: Tone
}

export function createShoppingList(
  input: NewShoppingListInput,
  now: number = Date.now(),
): ShoppingList {
  const name = cleanText(input.name, MAX_LIST_NAME) || 'ซื้อของ'
  return {
    id: uid(),
    name,
    emoji: cleanEmoji(input.emoji) ?? guessListEmoji(name),
    tone: isTone(input.tone) ? input.tone : toneFor(name),
    createdAt: now,
    completedAt: null,
    items: [],
  }
}

export function createShoppingItem(
  name: string,
  now: number = Date.now(),
): ShoppingItem | null {
  const clean = cleanText(name, MAX_ITEM_NAME)
  if (!clean) return null
  return {
    id: uid(),
    name: clean,
    emoji: guessItemEmoji(clean),
    picked: false,
    qty: 1,
    unitPrice: 0,
    createdAt: now,
    pickedAt: null,
  }
}

function replaceList(
  lists: readonly ShoppingList[],
  listId: string,
  update: (list: ShoppingList) => ShoppingList,
): ShoppingList[] {
  const index = lists.findIndex((list) => list.id === listId)
  if (index === -1) return lists as ShoppingList[]
  const current = lists[index]!
  const next = update(current)
  if (next === current) return lists as ShoppingList[]
  const copy = lists.slice()
  copy[index] = next
  return copy
}

function replaceItem(
  lists: readonly ShoppingList[],
  listId: string,
  itemId: string,
  update: (item: ShoppingItem) => ShoppingItem | null,
): ShoppingList[] {
  return replaceList(lists, listId, (list) => {
    const index = list.items.findIndex((item) => item.id === itemId)
    if (index === -1) return list
    const current = list.items[index]!
    const next = update(current)
    if (!next || next === current) return list
    const items = list.items.slice()
    items[index] = next
    return { ...list, items }
  })
}

export function addShoppingItem(
  lists: readonly ShoppingList[],
  listId: string,
  name: string,
  now: number = Date.now(),
): ShoppingList[] {
  const item = createShoppingItem(name, now)
  if (!item) return lists as ShoppingList[]
  return replaceList(lists, listId, (list) => ({ ...list, items: [...list.items, item] }))
}

export function toggleShoppingItem(
  lists: readonly ShoppingList[],
  listId: string,
  itemId: string,
  now: number = Date.now(),
): ShoppingList[] {
  return replaceItem(lists, listId, itemId, (item) => ({
    ...item,
    picked: !item.picked,
    pickedAt: item.picked ? null : now,
  }))
}

export interface ShoppingItemPatch {
  name?: string
  qty?: number
  unitPrice?: number
}

export function updateShoppingItem(
  lists: readonly ShoppingList[],
  listId: string,
  itemId: string,
  patch: ShoppingItemPatch,
): ShoppingList[] {
  return replaceItem(lists, listId, itemId, (item) => {
    const name =
      patch.name !== undefined ? cleanText(patch.name, MAX_ITEM_NAME) || item.name : item.name
    const qty =
      patch.qty !== undefined && Number.isFinite(patch.qty)
        ? Math.max(1, Math.round(patch.qty))
        : item.qty
    const unitPrice =
      patch.unitPrice !== undefined && Number.isFinite(patch.unitPrice)
        ? Math.max(0, roundMoney(patch.unitPrice))
        : item.unitPrice
    return { ...item, name, qty, unitPrice }
  })
}

export function removeShoppingItem(
  lists: readonly ShoppingList[],
  listId: string,
  itemId: string,
): ShoppingList[] {
  return replaceList(lists, listId, (list) => {
    if (!list.items.some((item) => item.id === itemId)) return list
    return { ...list, items: list.items.filter((item) => item.id !== itemId) }
  })
}

export function clearPickedItems(
  lists: readonly ShoppingList[],
  listId: string,
): ShoppingList[] {
  return replaceList(lists, listId, (list) => {
    if (!list.items.some((item) => item.picked)) return list
    return { ...list, items: list.items.filter((item) => !item.picked) }
  })
}

export interface ShoppingListMetaPatch {
  name?: string
  emoji?: string
  tone?: Tone
}

export function updateShoppingListMeta(
  lists: readonly ShoppingList[],
  listId: string,
  patch: ShoppingListMetaPatch,
): ShoppingList[] {
  return replaceList(lists, listId, (list) => {
    const name = patch.name !== undefined ? cleanText(patch.name, MAX_LIST_NAME) || list.name : list.name
    const emoji = patch.emoji !== undefined ? cleanEmoji(patch.emoji) ?? list.emoji : list.emoji
    const tone = isTone(patch.tone) ? patch.tone : list.tone
    return { ...list, name, emoji, tone }
  })
}

function isAllPicked(list: ShoppingList): boolean {
  return list.items.length > 0 && list.items.every((item) => item.picked)
}

export function completeShoppingList(
  lists: readonly ShoppingList[],
  listId: string,
  now: number = Date.now(),
): ShoppingList[] {
  return replaceList(lists, listId, (list) => {
    if (list.completedAt !== null || !isAllPicked(list)) return list
    return { ...list, completedAt: now }
  })
}

export function reopenShoppingList(
  lists: readonly ShoppingList[],
  listId: string,
): ShoppingList[] {
  return replaceList(lists, listId, (list) => {
    if (list.completedAt === null) return list
    return { ...list, completedAt: null }
  })
}

export function deleteShoppingList(
  lists: readonly ShoppingList[],
  listId: string,
): ShoppingList[] {
  if (!lists.some((list) => list.id === listId)) return lists as ShoppingList[]
  return lists.filter((list) => list.id !== listId)
}

export interface ShoppingItemPlacement {
  item: ShoppingItem
  index: number
}

/**
 * Re-inserts previously removed items at their original positions without
 * touching any other change made since (granular undo).
 */
export function restoreShoppingItems(
  lists: readonly ShoppingList[],
  listId: string,
  placements: readonly ShoppingItemPlacement[],
): ShoppingList[] {
  return replaceList(lists, listId, (list) => {
    let items = list.items
    let changed = false
    const ordered = [...placements].sort((a, b) => a.index - b.index)
    for (const placement of ordered) {
      if (items.some((existing) => existing.id === placement.item.id)) continue
      if (!changed) {
        items = items.slice()
        changed = true
      }
      const at = placement.index < 0 || placement.index > items.length ? items.length : placement.index
      items.splice(at, 0, placement.item)
    }
    return changed ? { ...list, items } : list
  })
}

export function restoreShoppingList(
  lists: readonly ShoppingList[],
  list: ShoppingList,
  index = -1,
): ShoppingList[] {
  if (lists.some((existing) => existing.id === list.id)) return lists as ShoppingList[]
  const copy = lists.slice()
  const at = index < 0 || index > copy.length ? copy.length : index
  copy.splice(at, 0, list)
  return copy
}

export interface ShoppingListStats {
  total: number
  picked: number
  pending: number
  progress: number
  spent: number
  estimate: number
}

export function listStats(list: ShoppingList): ShoppingListStats {
  const total = list.items.length
  let picked = 0
  let spent = 0
  let estimate = 0
  for (const item of list.items) {
    const line = roundMoney(item.qty * item.unitPrice)
    estimate += line
    if (item.picked) {
      picked += 1
      spent += line
    }
  }
  return {
    total,
    picked,
    pending: total - picked,
    progress: total ? Math.round((picked / total) * 100) : 0,
    spent: roundMoney(spent),
    estimate: roundMoney(estimate),
  }
}

export interface ShoppingSummary {
  activeLists: number
  completedLists: number
  pendingItems: number
  pickedItems: number
  totalLists: number
}

export function shoppingSummary(lists: readonly ShoppingList[]): ShoppingSummary {
  let activeLists = 0
  let completedLists = 0
  let pendingItems = 0
  let pickedItems = 0

  for (const list of lists) {
    if (list.completedAt === null) {
      activeLists += 1
      const stats = listStats(list)
      pendingItems += stats.pending
      pickedItems += stats.picked
    } else {
      completedLists += 1
    }
  }

  return { activeLists, completedLists, pendingItems, pickedItems, totalLists: lists.length }
}

export interface MonthlySpend {
  key: string
  label: string
  total: number
  listCount: number
  itemCount: number
}

export function monthlySpend(
  lists: readonly ShoppingList[],
  now: Date = new Date(),
): MonthlySpend {
  const key = monthKey(now.getTime())
  let total = 0
  let listCount = 0
  let itemCount = 0

  for (const list of lists) {
    if (list.completedAt === null || monthKey(list.completedAt) !== key) continue
    total += listStats(list).spent
    listCount += 1
    itemCount += list.items.length
  }

  return {
    key,
    label: monthLabel(now.getTime()),
    total: roundMoney(total),
    listCount,
    itemCount,
  }
}
