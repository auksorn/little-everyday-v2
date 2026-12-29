import type { ThemeId } from '../types'
import { DEFAULT_THEME, getTheme } from './themes'

export function applyTheme(themeId: ThemeId, doc: Document = document): void {
  const theme = getTheme(themeId)
  const root = doc.documentElement

  if (theme.id === DEFAULT_THEME) delete root.dataset.theme
  else root.dataset.theme = theme.id

  root.style.colorScheme = theme.isDark ? 'dark' : 'light'

  const themeColor = doc.querySelector('meta[name="theme-color"]')
  if (themeColor) themeColor.setAttribute('content', theme.themeColor)

  const statusBar = doc.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
  if (statusBar) statusBar.setAttribute('content', theme.isDark ? 'black' : 'default')
}

export function applyReduceMotion(value: boolean, doc: Document = document): void {
  const root = doc.documentElement
  if (value) root.dataset.reduceMotion = 'true'
  else delete root.dataset.reduceMotion
}
