import { afterEach, describe, expect, it } from 'vitest'
import { navigate, parseHash, routeToHash, useHashRoute } from '../../src/composables/useHashRoute'

afterEach(() => {
  window.location.hash = ''
})

describe('parseHash', () => {
  it('maps known routes', () => {
    expect(parseHash('')).toEqual({ page: 'home', id: null })
    expect(parseHash('#/')).toEqual({ page: 'home', id: null })
    expect(parseHash('#/home')).toEqual({ page: 'home', id: null })
    expect(parseHash('#/shopping')).toEqual({ page: 'shopping', id: null })
    expect(parseHash('#/shopping/abc-123')).toEqual({ page: 'shopping', id: 'abc-123' })
    expect(parseHash('#/tasks')).toEqual({ page: 'tasks', id: null })
    expect(parseHash('#/tasks/g-1')).toEqual({ page: 'tasks', id: 'g-1' })
    expect(parseHash('#/notes')).toEqual({ page: 'notes', id: null })
    expect(parseHash('#/settings')).toEqual({ page: 'settings', id: null })
  })

  it('falls back to home for unknown routes and decodes ids', () => {
    expect(parseHash('#/unknown')).toEqual({ page: 'home', id: null })
    expect(parseHash('#/notes/extra')).toEqual({ page: 'notes', id: null })
    expect(parseHash('#/shopping/a%20b')).toEqual({ page: 'shopping', id: 'a b' })
    expect(parseHash('#/shopping/%E0%B8%9A')).toEqual({ page: 'shopping', id: 'บ' })
    expect(parseHash('#/shopping/%E0%A4%A')).toEqual({ page: 'shopping', id: '%E0%A4%A' })
    expect(parseHash('#shopping')).toEqual({ page: 'shopping', id: null })
    expect(parseHash('#/shopping/')).toEqual({ page: 'shopping', id: null })
  })
})

describe('routeToHash', () => {
  it('builds hashes and encodes ids', () => {
    expect(routeToHash('home')).toBe('#/home')
    expect(routeToHash('shopping')).toBe('#/shopping')
    expect(routeToHash('shopping', 'a b')).toBe('#/shopping/a%20b')
    expect(routeToHash('tasks', 'g-1')).toBe('#/tasks/g-1')
    expect(routeToHash('notes')).toBe('#/notes')
    expect(routeToHash('settings')).toBe('#/settings')
    expect(parseHash(routeToHash('shopping', 'บ'))).toEqual({ page: 'shopping', id: 'บ' })
  })
})

describe('navigate / useHashRoute', () => {
  it('updates the shared route reactively and reacts to hashchange', () => {
    const { route } = useHashRoute()
    navigate('notes')
    expect(route.value).toEqual({ page: 'notes', id: null })
    expect(window.location.hash).toBe('#/notes')

    window.location.hash = '#/tasks/g-9'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    expect(route.value).toEqual({ page: 'tasks', id: 'g-9' })

    navigate('shopping', 'list 1')
    expect(route.value).toEqual({ page: 'shopping', id: 'list 1' })
    expect(window.location.hash).toBe('#/shopping/list%201')

    navigate('home')
    expect(route.value).toEqual({ page: 'home', id: null })
  })
})
