import type { Tone } from '../types'

const TONES: readonly Tone[] = ['sage', 'peach', 'butter', 'sky', 'lilac', 'rose']

const ITEM_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/นม|โยเกิร์ต|ชีส|เนย/i, '🥛'],
  [/ไข่/i, '🥚'],
  [/ข้าว/i, '🍚'],
  [/ทิชชู่|ทิชชู|กระดาษ/i, '🧻'],
  [/ขนมปัง|เบเกอรี่|baguette/i, '🍞'],
  [/ผัก|คะน้า|กะหล่ำ|แคร์รอต|broccoli/i, '🥬'],
  [/ผลไม้|แอปเปิล|กล้วย|ส้ม|มะม่วง/i, '🍎'],
  [/น้ำ|juice|กาแฟ|ชา/i, '🥤'],
  [/สบู่|ยาสีฟัน|แชมพู|ครีม|โลชั่น/i, '🧴'],
  [/ผงซักฟอก|น้ำยาล้างจาน|น้ำยาซักผ้า|ฟองน้ำ/i, '🧼'],
  [/ขนม|ช็อกโกแลต|คุกกี้/i, '🍪'],
  [/ไก่|หมู|เนื้อ|ปลา|กุ้ง/i, '🍖'],
]

const LIST_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/ของกิน|กับข้าว|อาหาร|grocery|fresh/i, '🛒'],
  [/ของใช้|ในบ้าน|ทำความสะอาด/i, '🧺'],
  [/ส่วนตัว|อาบน้ำ|สุขภัณฑ์/i, '🧴'],
  [/ของฝาก|ของขวัญ|ปาร์ตี้|party/i, '🎁'],
]

const GOAL_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/ออกกำลังกาย|วิ่ง|ฟิตเนส|gym/i, '🏃'],
  [/อ่าน|หนังสือ|เรียน/i, '📚'],
  [/บ้าน|กวาด|ถู|ซัก/i, '🧹'],
  [/งาน|โปรเจกต์|office/i, '💼'],
  [/ซื้อ|ช้อป/i, '🛒'],
  [/กิน|อาหาร|ทำกับข้าว/i, '🍳'],
]

function firstMatch(rules: ReadonlyArray<readonly [RegExp, string]>, text: string): string | null {
  for (const [pattern, emoji] of rules) {
    if (pattern.test(text)) return emoji
  }
  return null
}

export function guessItemEmoji(name = ''): string {
  return firstMatch(ITEM_RULES, String(name)) ?? '🛍️'
}

export function guessListEmoji(name = ''): string {
  return firstMatch(LIST_RULES, String(name)) ?? '📝'
}

export function guessGoalEmoji(title = ''): string {
  return firstMatch(GOAL_RULES, String(title)) ?? '🎯'
}

export function toneFor(name = ''): Tone {
  let sum = 0
  for (const char of String(name)) sum += char.codePointAt(0) ?? 0
  return TONES[sum % TONES.length] ?? 'sage'
}

export const TONE_KEYS = TONES
