import { describe, expect, it } from 'vitest'
import {
  MAX_NOTE_LENGTH,
  createNote,
  removeNote,
  restoreNote,
  sanitizeNote,
  sanitizeNotes,
  searchNotes,
  updateNoteContent,
} from '../../src/domain/notes'

const T = new Date(2026, 11, 29, 10, 0).getTime()

describe('notes', () => {
  it('sanitizes stored notes', () => {
    expect(sanitizeNotes(null)).toEqual([])
    expect(sanitizeNotes([null, { text: '  ' }, { text: '  ซื้อนม ', updatedAt: 'bad' }], T)).toEqual([
      { id: expect.any(String), text: 'ซื้อนม', createdAt: T, updatedAt: T },
    ])
    const long = sanitizeNote({ text: 'x'.repeat(MAX_NOTE_LENGTH + 10) }, T)
    expect(long?.text).toHaveLength(MAX_NOTE_LENGTH)
  })

  it('creates notes and rejects empty text', () => {
    expect(createNote('   ', T)).toBeNull()
    const note = createNote('  ความคิดดี ๆ ', T)
    expect(note).toMatchObject({ text: 'ความคิดดี ๆ', createdAt: T, updatedAt: T })
  })

  it('updates note content immutably and ignores empty updates', () => {
    const note = createNote('เดิม', T)!
    const notes = [note]
    const updated = updateNoteContent(notes, note.id, '  ใหม่ ', T + 1000)
    expect(updated[0]).toMatchObject({ text: 'ใหม่', createdAt: T, updatedAt: T + 1000 })
    expect(note.text).toBe('เดิม')

    expect(updateNoteContent(updated, note.id, '   ', T + 2000)).toBe(updated)
    expect(updateNoteContent(updated, note.id, 'x'.repeat(MAX_NOTE_LENGTH + 5), T + 2000)[0]?.text).toHaveLength(
      MAX_NOTE_LENGTH,
    )
    expect(updateNoteContent(updated, 'missing', 'x', T)).toBe(updated)
  })

  it('removes notes immutably', () => {
    const a = createNote('a', T)!
    const b = createNote('b', T)!
    const next = removeNote([a, b], a.id)
    expect(next.map((note) => note.id)).toEqual([b.id])
    expect(removeNote(next, 'missing')).toBe(next)
  })

  it('searches notes case-insensitively sorted by recently updated', () => {
    const a = createNote('ซื้อนม', T)!
    const b = createNote('โทรหา MOM', T + 1000)!
    const c = createNote('นมเปรี้ยว', T + 2000)!
    const notes = [a, b, c]

    expect(searchNotes(notes, '').map((note) => note.id)).toEqual([c.id, b.id, a.id])
    expect(searchNotes(notes, '  นม ').map((note) => note.id)).toEqual([c.id, a.id])
    expect(searchNotes(notes, 'mom').map((note) => note.id)).toEqual([b.id])
    expect(searchNotes(notes, 'ไม่มี').length).toBe(0)
  })

  it('restores a removed note at its original position', () => {
    const a = createNote('หนึ่ง', T)!
    const b = createNote('สอง', T + 1)!
    const c = createNote('สาม', T + 2)!
    const notes = [a, b, c]

    const removed = removeNote(notes, b.id)
    expect(restoreNote(removed, b, 1).map((note) => note.text)).toEqual(['หนึ่ง', 'สอง', 'สาม'])
    expect(restoreNote(notes, b, 1)).toBe(notes)
    expect(restoreNote([a, c], b, 99).map((note) => note.text)).toEqual(['หนึ่ง', 'สาม', 'สอง'])
    expect(restoreNote([a, c], b, -1).at(-1)!.id).toBe(b.id)
  })
})
