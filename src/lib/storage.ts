export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const STORAGE_PREFIX = 'little-everyday-v2.'

export const STORAGE_KEYS = {
  shopping: `${STORAGE_PREFIX}shopping.v1`,
  tasks: `${STORAGE_PREFIX}tasks.v1`,
  notes: `${STORAGE_PREFIX}notes.v1`,
  settings: `${STORAGE_PREFIX}settings.v1`,
} as const

export function getStorage(): KeyValueStorage | null {
  try {
    if (typeof window === 'undefined') return null
    return window.localStorage
  } catch {
    return null
  }
}

export function isStorageAvailable(storage: KeyValueStorage | null = getStorage()): boolean {
  if (!storage) return false
  const probe = `${STORAGE_PREFIX}__probe__`
  try {
    storage.setItem(probe, '1')
    const ok = storage.getItem(probe) === '1'
    storage.removeItem(probe)
    return ok
  } catch {
    return false
  }
}

export function readJson(key: string, storage: KeyValueStorage | null = getStorage()): unknown {
  if (!storage) return null
  try {
    const raw = storage.getItem(key)
    if (raw === null) return null
    return JSON.parse(raw) as unknown
  } catch {
    return null
  }
}

export function writeJson(
  key: string,
  value: unknown,
  storage: KeyValueStorage | null = getStorage(),
): boolean {
  if (!storage) return false
  try {
    storage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function removeKey(
  key: string,
  storage: KeyValueStorage | null = getStorage(),
): boolean {
  if (!storage) return false
  try {
    storage.removeItem(key)
    return true
  } catch {
    return false
  }
}

export function clearAppKeys(storage: KeyValueStorage | null = getStorage()): void {
  if (!storage) return
  const removable = new Set<string>(Object.values(STORAGE_KEYS))
  const iterable = storage as KeyValueStorage & {
    length?: number
    key?: (index: number) => string | null
  }
  if (typeof iterable.length === 'number' && typeof iterable.key === 'function') {
    for (let index = iterable.length - 1; index >= 0; index -= 1) {
      const key = iterable.key(index)
      if (key && key.startsWith(STORAGE_PREFIX)) removable.add(key)
    }
  }
  for (const key of removable) {
    try {
      storage.removeItem(key)
    } catch {
      /* ignore individual removal failures */
    }
  }
}
