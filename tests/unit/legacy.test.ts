import { describe, expect, it } from 'vitest'
import { importLegacyV1, LEGACY_V1_KEYS } from '../../src/lib/legacy'
import { DEFAULT_SETTINGS } from '../../src/lib/themes'

const T = new Date(2026, 11, 29, 10, 0).getTime()
const T2 = T + 60_000

function reader(snapshot: Record<string, unknown>) {
  return (key: string) => (key in snapshot ? snapshot[key] : null)
}

describe('importLegacyV1', () => {
  it('reports no data when v1 storage is empty', () => {
    const result = importLegacyV1(reader({}), T)
    expect(result.hasData).toBe(false)
    expect(result.shopping).toEqual([])
    expect(result.tasks).toEqual([])
    expect(result.notes).toEqual([])
    expect(result.settings).toEqual(DEFAULT_SETTINGS)
    expect(result.summary).toEqual({ lists: 0, goals: 0, notes: 0 })
  })

  it('maps v1 shopping lists, goals, notes and settings', () => {
    const snapshot = {
      [LEGACY_V1_KEYS.shopping]: [
        {
          id: 'l1',
          name: 'ของกิน',
          emoji: '🛒',
          color: 'sky',
          createdAt: T,
          completedAt: null,
          items: [
            {
              id: 'i1',
              name: 'นมสด',
              emoji: '',
              createdAt: T,
              picked: true,
              qty: 2,
              unitPrice: 15,
              total: 30,
              pickedAt: T2,
            },
            { id: 'i2', name: 'ไข่', picked: false, qty: 0, unitPrice: 0, createdAt: T },
          ],
        },
        { name: '' },
      ],
      [LEGACY_V1_KEYS.tasks]: [
        {
          id: 'g1',
          title: 'งานบ้าน',
          emoji: '🧹',
          createdAt: T,
          completedAt: null,
          dueDate: null,
          dueTime: null,
          todos: [
            {
              id: 'td1',
              text: 'ซักผ้า',
              done: false,
              createdAt: T,
              doneAt: null,
              dueDate: '2026-12-30',
              dueTime: '18:30',
            },
          ],
        },
      ],
      [LEGACY_V1_KEYS.notes]: [
        { id: 'n1', text: 'โน้ตเดิม', createdAt: T, updatedAt: T2 },
        { id: 'bad', text: '' },
      ],
      [LEGACY_V1_KEYS.settings]: {
        theme: 'night',
        reduceMotion: true,
        celebrate: true,
        quickCount: 6,
        notifyDue: true,
      },
    }

    const result = importLegacyV1(reader(snapshot), T)
    expect(result.hasData).toBe(true)
    expect(result.summary).toEqual({ lists: 1, goals: 1, notes: 1 })
    expect(result.shopping[0]).toMatchObject({
      id: 'l1',
      name: 'ของกิน',
      emoji: '🛒',
      tone: 'sky',
      completedAt: null,
    })
    expect(result.shopping[0]?.items).toHaveLength(2)
    expect(result.shopping[0]?.items[0]).toMatchObject({
      id: 'i1',
      name: 'นมสด',
      picked: true,
      qty: 2,
      unitPrice: 15,
      pickedAt: T2,
    })
    expect(result.shopping[0]?.items[0]?.emoji).toBe('🥛')
    expect(result.shopping[0]?.items[1]).toMatchObject({ name: 'ไข่', qty: 1, unitPrice: 0 })
    expect(result.tasks[0]).toMatchObject({ id: 'g1', title: 'งานบ้าน', emoji: '🧹' })
    expect(result.tasks[0]?.todos[0]).toMatchObject({
      id: 'td1',
      text: 'ซักผ้า',
      dueDate: '2026-12-30',
    })
    expect(result.tasks[0]?.todos[0]).not.toHaveProperty('dueTime')
    expect(result.notes).toEqual([{ id: 'n1', text: 'โน้ตเดิม', createdAt: T, updatedAt: T2 }])
    expect(result.settings).toEqual({ theme: 'night', reduceMotion: true })
  })

  it('wraps v1 single-list storage into a shopping list and a goal', () => {
    const snapshot = {
      [LEGACY_V1_KEYS.shoppingV1]: [
        { id: 'i1', name: 'ข้าวสาร', picked: true, qty: 1, unitPrice: 40, createdAt: T, pickedAt: T2 },
      ],
      [LEGACY_V1_KEYS.tasksV1]: [
        { id: 'td1', text: 'อ่านหนังสือ', done: true, createdAt: T, doneAt: T2 },
      ],
    }
    const result = importLegacyV1(reader(snapshot), T)
    expect(result.hasData).toBe(true)
    expect(result.shopping).toHaveLength(1)
    expect(result.shopping[0]?.name).toBe('ซื้อของ')
    expect(result.shopping[0]?.items).toHaveLength(1)
    expect(result.shopping[0]?.items[0]?.name).toBe('ข้าวสาร')
    expect(result.tasks).toHaveLength(1)
    expect(result.tasks[0]?.title).toBe('งานวันนี้')
    expect(result.tasks[0]?.todos[0]?.text).toBe('อ่านหนังสือ')
  })

  it('counts notes alone as data and ignores invalid values', () => {
    const snapshot = {
      [LEGACY_V1_KEYS.shopping]: 'not-an-array',
      [LEGACY_V1_KEYS.notes]: [{ text: 'มีแค่โน้ต' }],
    }
    const result = importLegacyV1(reader(snapshot), T)
    expect(result.hasData).toBe(true)
    expect(result.summary).toEqual({ lists: 0, goals: 0, notes: 1 })
    expect(result.shopping).toEqual([])
    expect(result.notes[0]?.text).toBe('มีแค่โน้ต')
  })
})
