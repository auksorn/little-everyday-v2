import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Note } from '../types'
import { readJson, STORAGE_KEYS, writeJson } from '../lib/storage'
import {
  createNote,
  removeNote as removeNoteFromList,
  restoreNote as restoreNoteInList,
  sanitizeNote,
  sanitizeNotes,
  searchNotes,
  updateNoteContent,
} from '../domain/notes'
import { markStorageFailure } from './storageStatus'

function loadNotes(): Note[] {
  const raw = readJson(STORAGE_KEYS.notes)
  return Array.isArray(raw) ? sanitizeNotes(raw) : []
}

export const useNotesStore = defineStore('notes', () => {
  const notes = ref<Note[]>(loadNotes())

  function persist(next: Note[]): void {
    if (!writeJson(STORAGE_KEYS.notes, next)) markStorageFailure()
  }

  function commit(next: Note[]): Note[] {
    notes.value = next
    persist(next)
    return next
  }

  const sortedNotes = computed(() => searchNotes(notes.value, ''))

  function search(query: string): Note[] {
    return searchNotes(notes.value, query)
  }

  function addNote(text: string): Note | null {
    const note = createNote(text)
    if (!note) return null
    commit([...notes.value, note])
    return note
  }

  function updateNote(id: string, text: string): boolean {
    const next = updateNoteContent(notes.value, id, text)
    if (next === notes.value) return false
    commit(next)
    return true
  }

  function removeNote(id: string): Note | null {
    const existing = notes.value.find((note) => note.id === id) ?? null
    if (!existing) return null
    commit(removeNoteFromList(notes.value, id))
    return existing
  }

  /** Granular undo: re-insert a removed note at its original position. */
  function restoreNote(note: Note, index = -1): void {
    const clean = sanitizeNote(note)
    if (!clean) return
    const next = restoreNoteInList(notes.value, clean, index)
    if (next !== notes.value) commit(next)
  }

  function restoreSnapshot(snapshot: readonly Note[]): void {
    commit(sanitizeNotes(snapshot))
  }

  function replaceAll(next: readonly Note[]): void {
    commit(sanitizeNotes(next))
  }

  return {
    notes,
    sortedNotes,
    search,
    addNote,
    updateNote,
    removeNote,
    restoreNote,
    restoreSnapshot,
    replaceAll,
  }
})
