import type { Settings, ThemeId } from '../types'
import { isRecord } from './guards'

export interface ThemeOption {
  id: ThemeId
  name: string
  description: string
  themeColor: string
  isDark: boolean
  preview: {
    bg: string
    surface: string
    accent: string
    ink: string
  }
}

export const THEMES: readonly ThemeOption[] = [
  {
    id: 'cream',
    name: 'ครีม–เซจ',
    description: 'กระดาษอุ่น ๆ กับสีเซจสงบ ๆ แบบสมุดโน้ตเล่มโปรด',
    themeColor: '#f3ecdf',
    isDark: false,
    preview: { bg: '#f3ecdf', surface: '#fffaf0', accent: '#3f6f54', ink: '#242b22' },
  },
  {
    id: 'blush',
    name: 'ชมพูบลัช',
    description: 'ชมพูอ่อนละมุน เหมือนสมุดปกผ้าสักหลาด',
    themeColor: '#fbeeef',
    isDark: false,
    preview: { bg: '#fbeeef', surface: '#fff9f8', accent: '#a84b65', ink: '#38262d' },
  },
  {
    id: 'night',
    name: 'ดำกลางคืน',
    description: 'โหมดมืดถนอมตา เหมาะกับจดก่อนนอน',
    themeColor: '#121513',
    isDark: true,
    preview: { bg: '#121513', surface: '#1b1f1c', accent: '#8fc8a4', ink: '#eef2ea' },
  },
  {
    id: 'sky',
    name: 'ฟ้าใส',
    description: 'ฟ้าสดชื่น โปร่งสบายเหมือนเช้าวันหยุด',
    themeColor: '#eaf2f7',
    isDark: false,
    preview: { bg: '#eaf2f7', surface: '#fafdff', accent: '#356b8f', ink: '#1d2a35' },
  },
  {
    id: 'lavender',
    name: 'ลาเวนเดอร์',
    description: 'ม่วงนุ่ม ๆ ผ่อนคลายเหมือนกลิ่นดอกลาเวนเดอร์',
    themeColor: '#f2eef9',
    isDark: false,
    preview: { bg: '#f2eef9', surface: '#fbf9ff', accent: '#6c4fa3', ink: '#2c2438' },
  },
]

export const DEFAULT_THEME: ThemeId = 'cream'

export const DEFAULT_SETTINGS: Settings = {
  theme: DEFAULT_THEME,
  reduceMotion: false,
}

export function isValidTheme(value: unknown): value is ThemeId {
  return typeof value === 'string' && THEMES.some((theme) => theme.id === value)
}

export function getTheme(id: string): ThemeOption {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0]!
}

export function sanitizeSettings(raw: unknown): Settings {
  if (!isRecord(raw)) return { ...DEFAULT_SETTINGS }
  return {
    theme: isValidTheme(raw.theme) ? raw.theme : DEFAULT_THEME,
    reduceMotion: raw.reduceMotion === true,
  }
}
