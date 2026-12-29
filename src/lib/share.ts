import type { Goal, ShoppingList } from '../types'
import { formatThaiDate, formatThaiDateFull } from './date'

const bahtFormatter = new Intl.NumberFormat('th-TH', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatBaht(value: number): string {
  const number = Number(value)
  if (!Number.isFinite(number)) return '0'
  return bahtFormatter.format(number)
}

function roundMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100
}

export function formatShoppingListText(list: ShoppingList | null): string {
  if (!list) return ''
  const lines = [`${list.emoji || '🛒'} ${list.name}`.replace(/\s+/g, ' ').trim()]

  if (!list.items.length) {
    lines.push('', '(ยังไม่มีรายการ)')
    return lines.join('\n')
  }

  const pending = list.items.filter((item) => !item.picked)
  const picked = list.items.filter((item) => item.picked)

  if (pending.length) {
    if (picked.length) lines.push('')
    lines.push('ต้องซื้อ')
    for (const item of pending) lines.push(`- [ ] ${item.name}`)
  }

  if (picked.length) {
    if (pending.length) lines.push('')
    lines.push('หยิบแล้ว')
    for (const item of picked) {
      const detail =
        item.qty > 1 || item.unitPrice > 0
          ? ` (${item.qty} × ฿${formatBaht(item.unitPrice)} = ฿${formatBaht(roundMoney(item.qty * item.unitPrice))})`
          : ''
      lines.push(`- [x] ${item.name}${detail}`)
    }
  }

  return lines.join('\n')
}

export function formatGoalText(goal: Goal | null): string {
  if (!goal) return ''
  const lines = [`${goal.emoji || '🎯'} เป้าหมาย: ${goal.title}`]
  if (goal.dueDate) lines.push(`ครบกำหนด ${formatThaiDateFull(goal.dueDate)}`)

  if (!goal.todos.length) {
    lines.push('', '(ยังไม่มีรายการ)')
    return lines.join('\n')
  }

  const pending = goal.todos.filter((todo) => !todo.done)
  const done = goal.todos.filter((todo) => todo.done)

  if (pending.length) {
    lines.push('', 'ยังไม่เสร็จ')
    for (const todo of pending) {
      const due = todo.dueDate ? ` (ครบกำหนด ${formatThaiDate(todo.dueDate)})` : ''
      lines.push(`- [ ] ${todo.text}${due}`)
    }
  }

  if (done.length) {
    lines.push('', 'เสร็จแล้ว')
    for (const todo of done) {
      const due = todo.dueDate ? ` (ครบกำหนด ${formatThaiDate(todo.dueDate)})` : ''
      lines.push(`- [x] ${todo.text}${due}`)
    }
  }

  return lines.join('\n')
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through to legacy copy */
  }

  try {
    if (typeof document.execCommand !== 'function') return false
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    document.body.removeChild(textarea)
    return copied
  } catch {
    return false
  }
}

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed'

export async function shareText(text: string, title = ''): Promise<ShareOutcome> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text })
      return 'shared'
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return 'cancelled'
    }
  }

  const copied = await copyText(text)
  return copied ? 'copied' : 'failed'
}
