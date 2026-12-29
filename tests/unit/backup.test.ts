import { describe, expect, it } from 'vitest'
import {
  createBackup,
  parseBackup,
  serializeBackup,
  type AppData,
} from '../../src/lib/backup'
import { createShoppingList } from '../../src/domain/shopping'
import { createGoal } from '../../src/domain/tasks'
import { createNote } from '../../src/domain/notes'
import { DEFAULT_SETTINGS } from '../../src/lib/themes'

const T = new Date(2026, 11, 29, 10, 0).getTime()

function sampleData(): AppData {
  return {
    shopping: [createShoppingList({ name: 'ของกิน' }, T)],
    tasks: [createGoal({ title: 'อ่านหนังสือ' }, T)],
    notes: [createNote('โน้ตทดสอบ', T)!],
    settings: { theme: 'night', reduceMotion: true },
  }
}

describe('backup', () => {
  it('creates a versioned backup and round-trips through JSON', () => {
    const data = sampleData()
    const backup = createBackup(data, T)
    expect(backup).toMatchObject({
      app: 'little-everyday-v2',
      schema: 1,
      exportedAt: T,
      data,
    })

    const text = serializeBackup(backup)
    expect(text).toContain('"little-everyday-v2"')
    const parsed = parseBackup(text, T + 1000)
    expect(parsed).toEqual({ ok: true, value: data })
  })

  it('sanitizes imported entries instead of trusting stored data', () => {
    const backup = {
      app: 'little-everyday-v2',
      schema: 1,
      data: {
        shopping: [{ name: 'ของกิน', items: [{ name: 'นมสด' }, null] }, { name: '' }],
        tasks: [{ title: 'งานบ้าน', todos: [{ text: 'ซักผ้า', done: true }] }],
        notes: [{ text: '  โน้ต ' }, { text: '' }],
        settings: { theme: 'neon', reduceMotion: 'yes' },
      },
    }
    const result = parseBackup(JSON.stringify(backup), T)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.shopping).toHaveLength(1)
    expect(result.value.shopping[0]?.items).toHaveLength(1)
    expect(result.value.tasks[0]?.todos).toHaveLength(1)
    expect(result.value.notes).toHaveLength(1)
    expect(result.value.settings).toEqual(DEFAULT_SETTINGS)
  })

  it('returns specific Thai errors for malformed backups', () => {
    expect(parseBackup('{not json', T)).toEqual({
      ok: false,
      error: 'ไฟล์สำรองไม่ใช่ JSON ที่ถูกต้อง',
    })
    expect(
      parseBackup(JSON.stringify({ app: 'other-app', schema: 1, data: {} }), T),
    ).toEqual({ ok: false, error: 'ไฟล์นี้ไม่ใช่ไฟล์สำรองของของจด v2' })
    expect(
      parseBackup(JSON.stringify({ app: 'little-everyday-v2', schema: 2, data: {} }), T),
    ).toEqual({ ok: false, error: 'เวอร์ชันไฟล์สำรองไม่รองรับ' })
    expect(
      parseBackup(JSON.stringify({ app: 'little-everyday-v2', schema: 1, data: null }), T),
    ).toEqual({ ok: false, error: 'ข้อมูลในไฟล์สำรองไม่ครบถ้วน' })
    expect(
      parseBackup(
        JSON.stringify({
          app: 'little-everyday-v2',
          schema: 1,
          data: { shopping: [], tasks: [], notes: [], settings: 'nope' },
        }),
        T,
      ),
    ).toEqual({ ok: false, error: 'ข้อมูลในไฟล์สำรองไม่ครบถ้วน' })
  })
})
