import { describe, expect, it } from 'vitest'
import {
  MAX_ITEM_NAME,
  MAX_LIST_NAME,
  addShoppingItem,
  clearPickedItems,
  completeShoppingList,
  createShoppingItem,
  createShoppingList,
  deleteShoppingList,
  listStats,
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
} from '../../src/domain/shopping'
import type { ShoppingList } from '../../src/types'

const T = new Date(2026, 11, 29, 10, 0).getTime()

function makeList(overrides: Partial<ShoppingList> = {}): ShoppingList {
  return {
    ...createShoppingList({ name: 'ของกิน' }, T),
    ...overrides,
  }
}

describe('sanitization', () => {
  it('drops invalid input and returns [] for non-arrays', () => {
    expect(sanitizeShoppingLists(null)).toEqual([])
    expect(sanitizeShoppingLists('nope')).toEqual([])
    expect(sanitizeShoppingLists([null, 42, { name: '   ' }, { name: 'ของกิน' }])).toHaveLength(1)
  })

  it('repairs an item record and normalizes v1 legacy fields', () => {
    const item = sanitizeShoppingItem(
      {
        id: 'i1',
        name: '  นมสด  ',
        picked: true,
        qty: 0,
        unitPrice: -5,
        pickedAt: null,
      },
      T,
    )
    expect(item).toMatchObject({
      id: 'i1',
      name: 'นมสด',
      picked: true,
      qty: 1,
      unitPrice: 0,
      pickedAt: T,
    })
    expect(item?.emoji).toBe('🥛')

    const legacyUnpicked = sanitizeShoppingItem(
      { name: 'ไข่', picked: false, qty: 0, unitPrice: 0 },
      T,
    )
    expect(legacyUnpicked).toMatchObject({ picked: false, qty: 1, unitPrice: 0, pickedAt: null })
  })

  it('repairs list records, colors and completed timestamps', () => {
    const list = sanitizeShoppingList(
      {
        id: 'l1',
        name: 'ของใช้ในบ้าน',
        color: 'not-a-tone',
        completedAt: 'yesterday',
        items: [{ name: 'ทิชชู่' }, null],
      },
      T,
    )
    expect(list).toMatchObject({ id: 'l1', name: 'ของใช้ในบ้าน', completedAt: null })
    expect(['sage', 'peach', 'butter', 'sky', 'lilac', 'rose']).toContain(list?.tone)
    expect(list?.items).toHaveLength(1)
    expect(sanitizeShoppingList({ name: '' }, T)).toBeNull()
  })

  it('keeps a valid explicit tone', () => {
    const list = sanitizeShoppingList({ name: 'ของฝาก', color: 'rose' }, T)
    expect(list?.tone).toBe('rose')
  })
})

describe('creation', () => {
  it('creates a trimmed list with fallback name, emoji and tone', () => {
    const list = createShoppingList({ name: '  ของกิน   ประจำสัปดาห์ ' }, T)
    expect(list.name).toBe('ของกิน ประจำสัปดาห์')
    expect(list.emoji).toBe('🛒')
    expect(['sage', 'peach', 'butter', 'sky', 'lilac', 'rose']).toContain(list.tone)
    expect(list.createdAt).toBe(T)
    expect(list.completedAt).toBeNull()
    expect(list.items).toEqual([])

    const fallback = createShoppingList({ name: '   ' }, T)
    expect(fallback.name).toBe('ซื้อของ')
  })

  it('respects custom emoji and tone and caps the name length', () => {
    const longName = 'ก'.repeat(MAX_LIST_NAME + 10)
    const list = createShoppingList({ name: longName, emoji: '🎁', tone: 'butter' }, T)
    expect(list.name).toHaveLength(MAX_LIST_NAME)
    expect(list.emoji).toBe('🎁')
    expect(list.tone).toBe('butter')
  })

  it('creates items and rejects blank names', () => {
    expect(createShoppingItem('   ', T)).toBeNull()
    const item = createShoppingItem('  ' + 'ข'.repeat(MAX_ITEM_NAME + 5), T)
    expect(item?.name).toHaveLength(MAX_ITEM_NAME)
    expect(item).toMatchObject({ picked: false, qty: 1, unitPrice: 0, pickedAt: null })
  })
})

describe('item operations are immutable', () => {
  const base = makeList()

  it('adds an item without mutating the original array or list', () => {
    const before = JSON.stringify(base)
    const next = addShoppingItem([base], base.id, '  นมสด ', T)
    expect(next).not.toBe([base])
    expect(next[0]?.items).toHaveLength(1)
    expect(next[0]?.items[0]?.name).toBe('นมสด')
    expect(JSON.stringify(base)).toBe(before)

    expect(addShoppingItem(next, base.id, '   ', T)).toBe(next)
    expect(addShoppingItem(next, 'missing', 'นม', T)).toBe(next)
  })

  it('toggles picked state with timestamps', () => {
    const added = addShoppingItem([base], base.id, 'นมสด', T)
    const itemId = added[0]!.items[0]!.id

    const picked = toggleShoppingItem(added, base.id, itemId, T + 1000)
    expect(picked[0]?.items[0]).toMatchObject({ picked: true, pickedAt: T + 1000 })
    expect(added[0]?.items[0]?.picked).toBe(false)

    const unpicked = toggleShoppingItem(picked, base.id, itemId, T + 2000)
    expect(unpicked[0]?.items[0]).toMatchObject({ picked: false, pickedAt: null })
    expect(toggleShoppingItem(unpicked, base.id, 'missing', T)).toBe(unpicked)
  })

  it('updates item name, qty and unit price with sanitization', () => {
    let lists = addShoppingItem([base], base.id, 'นมสด', T)
    const itemId = lists[0]!.items[0]!.id

    lists = updateShoppingItem(lists, base.id, itemId, {
      name: '  นมจืด  ',
      qty: 0,
      unitPrice: -3,
    })
    expect(lists[0]?.items[0]).toMatchObject({ name: 'นมจืด', qty: 1, unitPrice: 0 })

    lists = updateShoppingItem(lists, base.id, itemId, { qty: 3.4, unitPrice: 12.555 })
    expect(lists[0]?.items[0]).toMatchObject({ qty: 3, unitPrice: 12.56 })

    const unchanged = updateShoppingItem(lists, base.id, itemId, { name: '   ' })
    expect(unchanged[0]?.items[0]?.name).toBe('นมจืด')
    expect(updateShoppingItem(lists, base.id, 'missing', { qty: 2 })).toBe(lists)
  })

  it('removes single items and clears picked items', () => {
    let lists = addShoppingItem([base], base.id, 'นมสด', T)
    lists = addShoppingItem(lists, base.id, 'ไข่', T)
    lists = addShoppingItem(lists, base.id, 'ขนมปัง', T)
    const [milk, egg, bread] = lists[0]!.items

    lists = toggleShoppingItem(lists, base.id, egg!.id, T)
    const withoutMilk = removeShoppingItem(lists, base.id, milk!.id)
    expect(withoutMilk[0]?.items.map((item) => item.name)).toEqual(['ไข่', 'ขนมปัง'])
    expect(removeShoppingItem(lists, base.id, 'missing')).toBe(lists)

    const cleared = clearPickedItems(withoutMilk, base.id)
    expect(cleared[0]?.items.map((item) => item.name)).toEqual(['ขนมปัง'])
    expect(clearPickedItems(cleared, base.id)).toBe(cleared)
    expect(bread?.picked).toBe(false)
  })

  it('updates list metadata and validates tone', () => {
    const lists = [base]
    const renamed = updateShoppingListMeta(lists, base.id, {
      name: '  ของใช้   ส่วนตัว ',
      emoji: '🧴',
      tone: 'sky',
    })
    expect(renamed[0]).toMatchObject({ name: 'ของใช้ ส่วนตัว', emoji: '🧴', tone: 'sky' })
    expect(lists[0]?.name).toBe('ของกิน')

    const badTone = updateShoppingListMeta(renamed, base.id, {
      name: '   ',
      tone: 'neon' as never,
    })
    expect(badTone[0]?.name).toBe('ของใช้ ส่วนตัว')
    expect(badTone[0]?.tone).toBe('sky')
    expect(updateShoppingListMeta(lists, 'missing', { name: 'x' })).toBe(lists)
  })
})

describe('completion and lifecycle', () => {
  it('completes only when there is at least one item and all are picked', () => {
    const empty = createShoppingList({ name: 'ว่าง' }, T)
    expect(completeShoppingList([empty], empty.id, T)).toEqual([empty])

    const base = makeList()
    let lists = addShoppingItem([base], base.id, 'นมสด', T)
    const id = base.id
    expect(completeShoppingList(lists, id, T)).toBe(lists)

    lists = toggleShoppingItem(lists, id, lists[0]!.items[0]!.id, T)
    const completed = completeShoppingList(lists, id, T + 5000)
    expect(completed[0]?.completedAt).toBe(T + 5000)

    const reopened = reopenShoppingList(completed, id)
    expect(reopened[0]?.completedAt).toBeNull()
    expect(reopenShoppingList(reopened, id)).toBe(reopened)
    expect(completeShoppingList(lists, 'missing', T)).toBe(lists)
  })

  it('deletes lists immutably', () => {
    const a = makeList()
    const b = createShoppingList({ name: 'ของใช้' }, T)
    const next = deleteShoppingList([a, b], a.id)
    expect(next.map((list) => list.id)).toEqual([b.id])
    expect(deleteShoppingList(next, 'missing')).toBe(next)
  })
})

describe('stats and summaries', () => {
  it('computes per-list progress and money', () => {
    let list = createShoppingList({ name: 'ของกิน' }, T)
    const lists = addShoppingItem([list], list.id, 'นมสด', T)
    list = lists[0]!
    list = updateShoppingItem([list], list.id, list.items[0]!.id, { qty: 2, unitPrice: 15 })[0]!
    list = addShoppingItem([list], list.id, 'ไข่', T)[0]!
    list = toggleShoppingItem([list], list.id, list.items[0]!.id, T)[0]!

    expect(listStats(list)).toEqual({
      total: 2,
      picked: 1,
      pending: 1,
      progress: 50,
      spent: 30,
      estimate: 30,
    })

    const emptyList = createShoppingList({ name: 'ว่าง' }, T)
    expect(listStats(emptyList)).toEqual({
      total: 0,
      picked: 0,
      pending: 0,
      progress: 0,
      spent: 0,
      estimate: 0,
    })
  })

  it('summarizes active and completed lists', () => {
    let active = createShoppingList({ name: 'ของกิน' }, T)
    active = addShoppingItem([active], active.id, 'นม', T)[0]!
    active = addShoppingItem([active], active.id, 'ไข่', T)[0]!
    active = toggleShoppingItem([active], active.id, active.items[0]!.id, T)[0]!

    let done = createShoppingList({ name: 'ของใช้' }, T)
    done = addShoppingItem([done], done.id, 'สบู่', T)[0]!
    done = toggleShoppingItem([done], done.id, done.items[0]!.id, T)[0]!
    done = completeShoppingList([done], done.id, T)[0]!

    expect(shoppingSummary([active, done])).toEqual({
      activeLists: 1,
      completedLists: 1,
      pendingItems: 1,
      pickedItems: 1,
      totalLists: 2,
    })
  })

  it('tracks monthly spend from completed lists', () => {
    const december = new Date(2026, 11, 15, 12).getTime()
    const november = new Date(2026, 10, 15, 12).getTime()

    let dec = createShoppingList({ name: 'ธ.ค.' }, T)
    dec = addShoppingItem([dec], dec.id, 'นม', T)[0]!
    dec = updateShoppingItem([dec], dec.id, dec.items[0]!.id, { qty: 2, unitPrice: 25 })[0]!
    dec = toggleShoppingItem([dec], dec.id, dec.items[0]!.id, T)[0]!
    dec = completeShoppingList([dec], dec.id, december)[0]!

    let nov = createShoppingList({ name: 'พ.ย.' }, T)
    nov = addShoppingItem([nov], nov.id, 'ของเก่า', T)[0]!
    nov = updateShoppingItem([nov], nov.id, nov.items[0]!.id, { qty: 1, unitPrice: 100 })[0]!
    nov = toggleShoppingItem([nov], nov.id, nov.items[0]!.id, T)[0]!
    nov = completeShoppingList([nov], nov.id, november)[0]!

    expect(monthlySpend([dec, nov], new Date(2026, 11, 29))).toEqual({
      key: '2026-12',
      label: 'ธันวาคม 2569',
      total: 50,
      listCount: 1,
      itemCount: 1,
    })
    expect(monthlySpend([], new Date(2026, 11, 29))).toMatchObject({ total: 0, listCount: 0 })
  })

  it('restores removed items at their original position without touching later edits', () => {
    let lists = [createShoppingList({ name: 'ของใช้', emoji: '🧺', tone: 'sage' }, T)]
    const listId = lists[0]!.id
    lists = addShoppingItem(lists, listId, 'สบู่', T)
    lists = addShoppingItem(lists, listId, 'ยาสีฟัน', T)
    lists = addShoppingItem(lists, listId, 'ผ้าเช็ดตัว', T)
    const items = lists[0]!.items
    const removed = items[1]!
    const afterRemove = removeShoppingItem(lists, listId, removed.id)
    // A later, unrelated change: tick the last item.
    const last = afterRemove[0]!.items[1]!
    const afterToggle = toggleShoppingItem(afterRemove, listId, last.id, T)

    const restored = restoreShoppingItems(afterToggle, listId, [{ item: removed, index: 1 }])
    expect(restored[0]!.items.map((item) => item.name)).toEqual(['สบู่', 'ยาสีฟัน', 'ผ้าเช็ดตัว'])
    expect(restored[0]!.items.find((item) => item.id === last.id)!.picked).toBe(true)

    // Already-present items are left alone, and bad positions clamp to the end.
    const duplicate = restoreShoppingItems(restored, listId, [{ item: removed, index: 0 }])
    expect(duplicate).toBe(restored)
    const appended = restoreShoppingItems(
      removeShoppingItem(restored, listId, removed.id),
      listId,
      [{ item: removed, index: 99 }],
    )
    expect(appended[0]!.items.at(-1)!.id).toBe(removed.id)
    // Unknown lists are a no-op.
    expect(restoreShoppingItems(restored, 'missing', [{ item: removed, index: 0 }])).toBe(restored)
  })

  it('restores a removed list at its original position (granular undo)', () => {
    const first = createShoppingList({ name: 'แรก', emoji: '🛒', tone: 'sage' }, T)
    const second = createShoppingList({ name: 'สอง', emoji: '🧺', tone: 'sky' }, T + 1)
    const lists = [first, second]

    const removed = deleteShoppingList(lists, first.id)
    const restored = restoreShoppingList(removed, first, 0)
    expect(restored.map((list) => list.name)).toEqual(['แรก', 'สอง'])
    expect(restoreShoppingList(lists, first, 0)).toBe(lists)
    expect(restoreShoppingList([second], first, -1).map((list) => list.name)).toEqual(['สอง', 'แรก'])
  })
})
