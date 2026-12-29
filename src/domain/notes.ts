import type { Note } from '../types'
import { finiteOr, isRecord, nonEmptyString } from '../lib/guards'
import { uid } from '../lib/id'

export const MAX_NOTE_LENGTH = 500

function cleanNoteText(value: string): string {
  return value.trim().slice(0, MAX_NOTE_LENGTH)
}

export function sanitizeNote(raw: unknown, now: number = Date.now()): Note | null {
  if (!isRecord(raw) || typeof raw.text !== 'string') return null
  const text = cleanNoteText(raw.text)
  if (!text) return null

  const createdAt = finiteOr(raw.createdAt, now)
  return {
    id: nonEmptyString(raw.id) ?? uid(),
    text,
    createdAt,
    updatedAt: finiteOr(raw.updatedAt, createdAt),
  }
}

export function sanitizeNotes(raw: unknown, now: number = Date.now()): Note[] {
  if (!Array.isArray(raw)) return []
  return raw.map((note) => sanitizeNote(note, now)).filter((note): note is Note => note !== null)
}

export function createNote(text: string, now: number = Date.now()): Note | null {
  const clean = cleanNoteText(String(text))
  if (!clean) return null
  return {
    id: uid(),
    text: clean,
    createdAt: now,
    updatedAt: now,
  }
}

export function updateNoteContent(
  notes: readonly Note[],
  id: string,
  text: string,
  now: number = Date.now(),
): Note[] {
  const clean = cleanNoteText(String(text))
  if (!clean) return notes as Note[]
  const index = notes.findIndex((note) => note.id === id)
  if (index === -1) return notes as Note[]
  const copy = notes.slice()
  copy[index] = { ...notes[index]!, text: clean, updatedAt: now }
  return copy
}

export function removeNote(notes: readonly Note[], id: string): Note[] {
  if (!notes.some((note) => note.id === id)) return notes as Note[]
  return notes.filter((note) => note.id !== id)
}

/** Re-inserts a removed note at its original position (granular undo). */
export function restoreNote(notes: readonly Note[], note: Note, index = -1): Note[] {
  if (notes.some((existing) => existing.id === note.id)) return notes as Note[]
  const copy = notes.slice()
  const at = index < 0 || index > copy.length ? copy.length : index
  copy.splice(at, 0, note)
  return copy
}

export function searchNotes(notes: readonly Note[], query: string): Note[] {
  const sorted = [...notes].sort((a, b) => b.updatedAt - a.updatedAt)
  const needle = String(query).trim().toLowerCase()
  if (!needle) return sorted
  return sorted.filter((note) => note.text.toLowerCase().includes(needle))
}
