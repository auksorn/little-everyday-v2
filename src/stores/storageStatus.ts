import { ref } from 'vue'
import { isStorageAvailable } from '../lib/storage'

/**
 * Tracks whether localStorage is usable. Any persistence failure flips this to
 * false so the UI can show a non-blocking "changes won't be saved" banner.
 */
export const storageAvailable = ref(true)

export function checkStorage(): boolean {
  storageAvailable.value = isStorageAvailable()
  return storageAvailable.value
}

export function markStorageFailure(): void {
  storageAvailable.value = false
}
