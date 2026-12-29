import { afterEach, describe, expect, it, vi } from 'vitest'
import { copyText, formatGoalText, formatShoppingListText, shareText } from '../../src/lib/share'
import {
  addShoppingItem,
  createShoppingItem,
  createShoppingList,
  toggleShoppingItem,
  updateShoppingItem,
} from '../../src/domain/shopping'
import { addTodo, createGoal, toggleTodo } from '../../src/domain/tasks'

const T = new Date(2026, 11, 29, 10, 0).getTime()

function sampleList() {
  const base = createShoppingList({ name: 'ของกิน', emoji: '🛒' }, T)
  let lists = addShoppingItem([base], base.id, 'นมสด', T)
  lists = addShoppingItem(lists, base.id, 'ข้าวสาร', T)
  const [milk, rice] = lists[0]!.items
  lists = toggleShoppingItem(lists, base.id, rice!.id, T)
  lists = updateShoppingItem(lists, base.id, rice!.id, { qty: 2, unitPrice: 45 })
  return { list: lists[0]!, milkId: milk!.id, riceId: rice!.id }
}

function restoreNavigator() {
  // jsdom navigator properties we override in tests
  delete (navigator as unknown as Record<string, unknown>).share
  delete (navigator as unknown as Record<string, unknown>).clipboard
}

afterEach(() => {
  restoreNavigator()
})

describe('formatShoppingListText', () => {
  it('lists pending and picked sections with money details', () => {
    const { list } = sampleList()
    expect(formatShoppingListText(list)).toBe(
      [
        '🛒 ของกิน',
        '',
        'ต้องซื้อ',
        '- [ ] นมสด',
        '',
        'หยิบแล้ว',
        '- [x] ข้าวสาร (2 × ฿45 = ฿90)',
      ].join('\n'),
    )
  })

  it('handles empty lists', () => {
    const empty = createShoppingList({ name: 'ว่าง' }, T)
    expect(formatShoppingListText(empty)).toContain('(ยังไม่มีรายการ)')
    expect(formatShoppingListText(null)).toBe('')
    expect(createShoppingItem('x', T)).not.toBeNull()
  })
})

describe('formatGoalText', () => {
  it('includes due dates and separates pending from done todos', () => {
    const base = createGoal({ title: 'อ่านหนังสือ', emoji: '📚', dueDate: '2026-12-31' }, T)
    let goals = addTodo([base], base.id, 'บทที่ 1', '2026-12-30', T)
    goals = addTodo(goals, base.id, 'บทที่ 2', null, T)
    const [first, second] = goals[0]!.todos
    goals = toggleTodo(goals, base.id, first!.id, T)
    expect(formatGoalText(goals[0]!)).toBe(
      [
        '📚 เป้าหมาย: อ่านหนังสือ',
        'ครบกำหนด 31 ธ.ค. 2569',
        '',
        'ยังไม่เสร็จ',
        '- [ ] บทที่ 2',
        '',
        'เสร็จแล้ว',
        '- [x] บทที่ 1 (ครบกำหนด 30 ธ.ค.)',
      ].join('\n'),
    )
    expect(second).toBeDefined()
  })

  it('handles goals without todos and null input', () => {
    const goal = createGoal({ title: 'ว่าง' }, T)
    expect(formatGoalText(goal)).toContain('(ยังไม่มีรายการ)')
    expect(formatGoalText(null)).toBe('')
  })
})

describe('copyText / shareText', () => {
  it('uses the clipboard API when available', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
    await expect(copyText('สวัสดี')).resolves.toBe(true)
    expect(writeText).toHaveBeenCalledWith('สวัสดี')
  })

  it('falls back to execCommand and reports failure', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'))
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
    const execCommand = vi.fn().mockReturnValue(true)
    Object.defineProperty(document, 'execCommand', { value: execCommand, configurable: true })
    await expect(copyText('สวัสดี')).resolves.toBe(true)
    expect(execCommand).toHaveBeenCalledWith('copy')

    execCommand.mockImplementation(() => {
      throw new Error('nope')
    })
    await expect(copyText('สวัสดี')).resolves.toBe(false)
  })

  it('shares via navigator.share and handles cancellation', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    await expect(shareText('ข้อความ', 'หัวข้อ')).resolves.toBe('shared')
    expect(share).toHaveBeenCalledWith({ title: 'หัวข้อ', text: 'ข้อความ' })

    const abort = Object.assign(new Error('cancelled'), { name: 'AbortError' })
    share.mockRejectedValue(abort)
    await expect(shareText('ข้อความ', 'หัวข้อ')).resolves.toBe('cancelled')
  })

  it('falls back to copy when Web Share fails or is missing', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
    const share = vi.fn().mockRejectedValue(new Error('not allowed'))
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    await expect(shareText('ข้อความ')).resolves.toBe('copied')

    writeText.mockRejectedValue(new Error('denied'))
    delete (document as unknown as Record<string, unknown>).execCommand
    Object.defineProperty(document, 'execCommand', { value: undefined, configurable: true })
    await expect(shareText('ข้อความ')).resolves.toBe('failed')
  })
})
