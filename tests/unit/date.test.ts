import { describe, expect, it } from 'vitest'
import {
  dueStatus,
  formatThaiDate,
  formatThaiDateFull,
  greeting,
  isValidDateString,
  monthKey,
  monthLabel,
  relativeTime,
  thaiDate,
  toDateInputValue,
} from '../../src/lib/date'

describe('thaiDate', () => {
  it('formats a Thai weekday and short date', () => {
    expect(thaiDate(new Date(2026, 11, 29))).toBe('วันอังคาร · 29 ธ.ค.')
    expect(thaiDate(new Date(2026, 0, 1))).toBe('วันพฤหัสบดี · 1 ม.ค.')
  })
})

describe('greeting', () => {
  it('changes with the time of day', () => {
    expect(greeting(new Date(2026, 11, 29, 7, 30))).toBe('อรุณสวัสดิ์')
    expect(greeting(new Date(2026, 11, 29, 13, 0))).toBe('สวัสดีตอนบ่าย')
    expect(greeting(new Date(2026, 11, 29, 19, 0))).toBe('สวัสดีตอนเย็น')
  })
})

describe('date helpers', () => {
  it('formats local YYYY-MM-DD', () => {
    expect(toDateInputValue(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(toDateInputValue(new Date(2026, 11, 29))).toBe('2026-12-29')
  })

  it('validates real calendar dates only', () => {
    expect(isValidDateString('2026-12-29')).toBe(true)
    expect(isValidDateString('2028-02-29')).toBe(true)
    expect(isValidDateString('2026-02-30')).toBe(false)
    expect(isValidDateString('2026-13-01')).toBe(false)
    expect(isValidDateString('2026-2-3')).toBe(false)
    expect(isValidDateString(null)).toBe(false)
    expect(isValidDateString(20261229)).toBe(false)
  })

  it('formats Thai short and full dates with Buddhist year', () => {
    expect(formatThaiDate('2026-12-29')).toBe('29 ธ.ค.')
    expect(formatThaiDateFull('2026-12-29')).toBe('29 ธ.ค. 2569')
    expect(formatThaiDate('bad')).toBe('')
    expect(formatThaiDateFull('2026-02-31')).toBe('')
  })

  it('formats month labels and keys in Buddhist era', () => {
    expect(monthKey(new Date(2026, 11, 29).getTime())).toBe('2026-12')
    expect(monthLabel(new Date(2026, 11, 29).getTime())).toBe('ธันวาคม 2569')
    expect(monthLabel(new Date(2027, 0, 2).getTime())).toBe('มกราคม 2570')
  })
})

describe('dueStatus', () => {
  const now = new Date(2026, 11, 29, 10, 0)

  it('returns null for invalid dates', () => {
    expect(dueStatus('not-a-date', now)).toBeNull()
  })

  it('marks overdue dates', () => {
    expect(dueStatus('2026-12-28', now)).toEqual({
      state: 'overdue',
      shortLabel: 'เลยกำหนด',
      label: 'เลยกำหนด · 28 ธ.ค.',
      days: -1,
    })
  })

  it('marks today, tomorrow and later', () => {
    expect(dueStatus('2026-12-29', now)).toMatchObject({
      state: 'today',
      shortLabel: 'วันนี้',
      days: 0,
    })
    expect(dueStatus('2026-12-30', now)).toMatchObject({
      state: 'soon',
      shortLabel: 'พรุ่งนี้',
      days: 1,
    })
    const later = dueStatus('2027-01-02', now)
    expect(later).toMatchObject({ state: 'upcoming', shortLabel: 'อีก 4 วัน', days: 4 })
    expect(later?.label).toBe('ครบกำหนด 2 ม.ค.')
  })
})

describe('relativeTime', () => {
  const now = new Date(2026, 11, 29, 15, 0).getTime()

  it('returns empty string for invalid input', () => {
    expect(relativeTime(Number.NaN, now)).toBe('')
  })

  it('describes recent, same-day, yesterday and older timestamps', () => {
    expect(relativeTime(now - 20_000, now)).toBe('เมื่อสักครู่')
    expect(relativeTime(now - 5 * 60_000, now)).toBe('5 นาทีที่แล้ว')
    expect(relativeTime(new Date(2026, 11, 29, 9, 5).getTime(), now)).toBe('วันนี้ 09:05')
    expect(relativeTime(new Date(2026, 11, 28, 21, 40).getTime(), now)).toBe('เมื่อวาน 21:40')
    expect(relativeTime(new Date(2026, 10, 28, 8, 0).getTime(), now)).toBe('28 พ.ย.')
  })
})
