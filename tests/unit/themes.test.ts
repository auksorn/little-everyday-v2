import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SETTINGS,
  DEFAULT_THEME,
  THEMES,
  getTheme,
  isValidTheme,
  sanitizeSettings,
} from '../../src/lib/themes'

describe('themes', () => {
  it('ships five unique themes with a valid default', () => {
    expect(THEMES).toHaveLength(5)
    expect(new Set(THEMES.map((theme) => theme.id)).size).toBe(5)
    expect(DEFAULT_THEME).toBe('cream')
    expect(THEMES.map((theme) => theme.name)).toEqual([
      'ครีม–เซจ',
      'ชมพูบลัช',
      'ดำกลางคืน',
      'ฟ้าใส',
      'ลาเวนเดอร์',
    ])
    expect(getTheme('cream').isDark).toBe(false)
    expect(getTheme('night').isDark).toBe(true)
    expect(getTheme('unknown-id')).toEqual(THEMES[0])
  })

  it('validates theme ids', () => {
    expect(isValidTheme('night')).toBe(true)
    expect(isValidTheme('neon')).toBe(false)
    expect(isValidTheme(null)).toBe(false)
  })
})

describe('sanitizeSettings', () => {
  it('returns defaults for garbage input', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS)
    expect(sanitizeSettings('nope')).toEqual(DEFAULT_SETTINGS)
    expect(sanitizeSettings({ theme: 'neon', reduceMotion: 'yes' })).toEqual({
      theme: 'cream',
      reduceMotion: false,
    })
  })

  it('keeps valid settings', () => {
    expect(sanitizeSettings({ theme: 'night', reduceMotion: true })).toEqual({
      theme: 'night',
      reduceMotion: true,
    })
  })
})
