import { describe, expect, it } from 'vitest'
import {
  STORAGE_KEYS,
  STORAGE_PREFIX,
  clearAppKeys,
  isStorageAvailable,
  readJson,
  removeKey,
  writeJson,
  type KeyValueStorage,
} from '../../src/lib/storage'

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & {
  data: Record<string, string>
} {
  const data: Record<string, string> = { ...initial }
  return {
    data,
    getItem: (key) => (key in data ? data[key] ?? null : null),
    setItem: (key, value) => {
      data[key] = value
    },
    removeItem: (key) => {
      delete data[key]
    },
  }
}

describe('storage helpers', () => {
  it('uses a v2-prefixed key namespace that does not collide with v1', () => {
    expect(STORAGE_KEYS.shopping.startsWith(STORAGE_PREFIX)).toBe(true)
    expect(STORAGE_PREFIX).toBe('little-everyday-v2.')
    expect(STORAGE_KEYS.shopping).not.toBe('khong-jod.shopping.v2')
  })

  it('reads and writes JSON safely', () => {
    const storage = memoryStorage({ broken: '{not json' })
    expect(readJson('missing', storage)).toBeNull()
    expect(readJson('broken', storage)).toBeNull()
    expect(readJson('ok', storage)).toBeNull()

    expect(writeJson('ok', { a: 1 }, storage)).toBe(true)
    expect(storage.data.ok).toBe('{"a":1}')
    expect(readJson('ok', storage)).toEqual({ a: 1 })

    expect(removeKey('ok', storage)).toBe(true)
    expect('ok' in storage.data).toBe(false)
  })

  it('reports write failures instead of throwing', () => {
    const broken: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
      removeItem: () => {
        throw new Error('denied')
      },
    }
    expect(writeJson('x', 1, broken)).toBe(false)
    expect(removeKey('x', broken)).toBe(false)
    expect(isStorageAvailable(broken)).toBe(false)
  })

  it('detects working storage', () => {
    const storage = memoryStorage()
    expect(isStorageAvailable(storage)).toBe(true)
    expect(Object.keys(storage.data)).toHaveLength(0)
    expect(isStorageAvailable(memoryStorage())).toBe(true)
  })

  it('clears only app keys', () => {
    const storage = memoryStorage({
      [`${STORAGE_PREFIX}shopping.v1`]: '[]',
      [`${STORAGE_PREFIX}notes.v1`]: '[]',
      'khong-jod.notes.v1': '[1]',
      other: 'keep',
    })
    clearAppKeys(storage)
    expect(Object.keys(storage.data).sort()).toEqual(['khong-jod.notes.v1', 'other'])
  })

  it('uses window.localStorage by default in the browser', () => {
    writeJson('little-everyday-v2.test', { ok: true })
    expect(readJson('little-everyday-v2.test')).toEqual({ ok: true })
    expect(isStorageAvailable()).toBe(true)
    clearAppKeys()
    expect(readJson('little-everyday-v2.test')).toBeNull()
  })
})
