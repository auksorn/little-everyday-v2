import { ref } from 'vue'

export type Page = 'home' | 'shopping' | 'tasks' | 'notes' | 'settings'

export interface Route {
  page: Page
  id: string | null
}

const PAGES: readonly Page[] = ['home', 'shopping', 'tasks', 'notes', 'settings']

function decodeId(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#/, '').replace(/^\/+/, '')
  if (!clean) return { page: 'home', id: null }

  const [first, second] = clean.split('/')
  if (!first || !PAGES.includes(first as Page)) return { page: 'home', id: null }
  const page = first as Page

  if (page === 'shopping' || page === 'tasks') {
    const id = second ? decodeId(second) : ''
    return { page, id: id || null }
  }
  return { page, id: null }
}

export function routeToHash(page: Page, id: string | null = null): string {
  if ((page === 'shopping' || page === 'tasks') && id) {
    return `#/${page}/${encodeURIComponent(id)}`
  }
  return `#/${page}`
}

function currentHash(): string {
  return typeof window === 'undefined' ? '' : window.location.hash
}

const route = ref<Route>(parseHash(currentHash()))
let listening = false

function syncFromLocation(): void {
  route.value = parseHash(currentHash())
}

function ensureListener(): void {
  if (listening || typeof window === 'undefined') return
  window.addEventListener('hashchange', syncFromLocation)
  listening = true
}

export function navigate(page: Page, id: string | null = null): void {
  const hash = routeToHash(page, id)
  if (typeof window !== 'undefined' && window.location.hash !== hash) {
    window.location.hash = hash
  }
  route.value = parseHash(hash)
}

export function useHashRoute(): { route: typeof route; navigate: typeof navigate } {
  ensureListener()
  syncFromLocation()
  return { route, navigate }
}
