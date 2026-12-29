import type { BackupFile, Goal, Note, Result, Settings, ShoppingList } from '../types'
import { sanitizeNotes } from '../domain/notes'
import { sanitizeShoppingLists } from '../domain/shopping'
import { sanitizeGoals } from '../domain/tasks'
import { isRecord } from './guards'
import { sanitizeSettings } from './themes'

export interface AppData {
  shopping: ShoppingList[]
  tasks: Goal[]
  notes: Note[]
  settings: Settings
}

export const BACKUP_APP = 'little-everyday-v2'
export const BACKUP_SCHEMA = 1

export function createBackup(data: AppData, now: number = Date.now()): BackupFile {
  return {
    app: BACKUP_APP,
    schema: BACKUP_SCHEMA,
    exportedAt: now,
    data: {
      shopping: data.shopping,
      tasks: data.tasks,
      notes: data.notes,
      settings: data.settings,
    },
  }
}

export function serializeBackup(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2)
}

function fail(error: string): Result<AppData> {
  return { ok: false, error }
}

export function parseBackup(text: string, now: number = Date.now()): Result<AppData> {
  let parsed: unknown
  try {
    parsed = JSON.parse(text) as unknown
  } catch {
    return fail('ไฟล์สำรองไม่ใช่ JSON ที่ถูกต้อง')
  }

  if (!isRecord(parsed) || parsed.app !== BACKUP_APP) {
    return fail('ไฟล์นี้ไม่ใช่ไฟล์สำรองของของจด v2')
  }
  if (parsed.schema !== BACKUP_SCHEMA) {
    return fail('เวอร์ชันไฟล์สำรองไม่รองรับ')
  }

  const data = parsed.data
  if (
    !isRecord(data) ||
    !Array.isArray(data.shopping) ||
    !Array.isArray(data.tasks) ||
    !Array.isArray(data.notes) ||
    !isRecord(data.settings)
  ) {
    return fail('ข้อมูลในไฟล์สำรองไม่ครบถ้วน')
  }

  return {
    ok: true,
    value: {
      shopping: sanitizeShoppingLists(data.shopping, now),
      tasks: sanitizeGoals(data.tasks, now),
      notes: sanitizeNotes(data.notes, now),
      settings: sanitizeSettings(data.settings),
    },
  }
}
