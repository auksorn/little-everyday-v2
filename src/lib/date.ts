const MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
] as const

const MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
] as const

const WEEKDAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'] as const

export const THAI_BAHT_YEAR_OFFSET = 543

export interface DueInfo {
  state: 'overdue' | 'today' | 'soon' | 'upcoming'
  shortLabel: string
  label: string
  days: number
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function clock(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

function parseDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  if (year === undefined || month === undefined || day === undefined) return null
  const date = new Date(year, month - 1, day)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }
  return date
}

export function thaiDate(date: Date = new Date()): string {
  return `วัน${WEEKDAYS[date.getDay()]} · ${date.getDate()} ${MONTHS[date.getMonth()]}`
}

export function greeting(date: Date = new Date()): string {
  const hour = date.getHours()
  if (hour < 12) return 'อรุณสวัสดิ์'
  if (hour < 17) return 'สวัสดีตอนบ่าย'
  return 'สวัสดีตอนเย็น'
}

export function toDateInputValue(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function isValidDateString(value: unknown): value is string {
  return typeof value === 'string' && parseDate(value) !== null
}

export function formatThaiDate(value: string): string {
  const date = parseDate(value)
  if (!date) return ''
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`
}

export function formatThaiDateFull(value: string): string {
  const date = parseDate(value)
  if (!date) return ''
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear() + THAI_BAHT_YEAR_OFFSET}`
}

export function dueStatus(value: string, now: Date = new Date()): DueInfo | null {
  const date = parseDate(value)
  if (!date) return null

  const today = toDateInputValue(now)
  const todayDate = parseDate(today)
  if (!todayDate) return null

  const days = Math.round(
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
      Date.UTC(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate())) /
      86_400_000,
  )

  if (days < 0) {
    return {
      state: 'overdue',
      shortLabel: 'เลยกำหนด',
      label: `เลยกำหนด · ${formatThaiDate(value)}`,
      days,
    }
  }
  if (days === 0) {
    return { state: 'today', shortLabel: 'วันนี้', label: 'ครบกำหนดวันนี้', days }
  }
  if (days === 1) {
    return { state: 'soon', shortLabel: 'พรุ่งนี้', label: 'ครบกำหนดพรุ่งนี้', days }
  }
  return {
    state: 'upcoming',
    shortLabel: `อีก ${days} วัน`,
    label: `ครบกำหนด ${formatThaiDate(value)}`,
    days,
  }
}

export function relativeTime(timestamp: number, now: number = Date.now()): string {
  const time = Number(timestamp)
  if (!Number.isFinite(time)) return ''

  const nowDate = new Date(now)
  const date = new Date(time)
  const diff = now - time

  if (diff >= 0 && diff < 60_000) return 'เมื่อสักครู่'
  if (diff >= 0 && diff < 3_600_000) return `${Math.max(1, Math.floor(diff / 60_000))} นาทีที่แล้ว`

  const startOfToday = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate(),
  ).getTime()
  const startOfYesterday = startOfToday - 86_400_000

  if (time >= startOfToday) return `วันนี้ ${clock(date)}`
  if (time >= startOfYesterday) return `เมื่อวาน ${clock(date)}`
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`
}

export function monthKey(timestamp: number): string {
  const date = new Date(timestamp)
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`
}

export function monthLabel(timestamp: number): string {
  const date = new Date(timestamp)
  return `${MONTHS_FULL[date.getMonth()]} ${date.getFullYear() + THAI_BAHT_YEAR_OFFSET}`
}
