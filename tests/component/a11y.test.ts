import type { VueWrapper } from '@vue/test-utils'
import axe from 'axe-core'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useNotesStore } from '../../src/stores/notes'
import { useShoppingStore } from '../../src/stores/shopping'
import { useTasksStore } from '../../src/stores/tasks'
import { buttonByText, click, flush, goTo, mountApp } from './helpers'

let wrapper: VueWrapper | null = null

beforeEach(() => {
  window.location.hash = ''
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  window.location.hash = ''
})

async function expectNoViolations(context: string): Promise<void> {
  const results = await axe.run(document.body, {
    rules: {
      'color-contrast': { enabled: false },
    },
  })
  const summary = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.map((node) => node.html),
  }))
  expect(summary, `${context}: ${JSON.stringify(summary, null, 2)}`).toEqual([])
}

function seedData(): void {
  const shopping = useShoppingStore()
  const tasks = useTasksStore()
  const notes = useNotesStore()

  const list = shopping.addList({ name: 'ของกินประจำสัปดาห์', emoji: '🛒', tone: 'sage' })
  shopping.addItem(list.id, 'นมสด')
  shopping.addItem(list.id, 'ไข่ไก่')
  const firstItem = shopping.getList(list.id)!.items[0]!
  shopping.toggleItem(list.id, firstItem.id)

  const goal = tasks.addGoal({ title: 'งานบ้านสัปดาห์นี้', emoji: '🧹', dueDate: '2026-12-31' })
  tasks.addTodo(goal.id, 'ซักผ้าสี', '2026-12-30')
  tasks.addTodo(goal.id, 'ถูบ้าน')

  notes.addNote('ซื้อนมให้หมา กับจดเบอร์ช่างซ่อมไว้ด้วย')
  notes.addNote('ความคิดดี ๆ มักมาตอนอาบน้ำ')
}

describe('accessibility (axe)', () => {
  it('home, shopping, tasks, notes and settings pages have no detectable violations', async () => {
    ;({ wrapper } = await mountApp('home'))
    await expectNoViolations('home empty')

    seedData()
    await flush(2)
    await goTo('home')
    await expectNoViolations('home populated')

    await goTo('shopping')
    await expectNoViolations('shopping list')

    const shopping = useShoppingStore()
    await goTo('shopping', shopping.lists[0]!.id)
    await expectNoViolations('shopping detail')

    await goTo('tasks')
    await expectNoViolations('tasks list')

    const tasks = useTasksStore()
    await goTo('tasks', tasks.goals[0]!.id)
    await expectNoViolations('task detail')

    await goTo('notes')
    await expectNoViolations('notes')

    await goTo('settings')
    await expectNoViolations('settings')
  })

  it('open sheets and toasts have no detectable violations', async () => {
    ;({ wrapper } = await mountApp('shopping'))
    click(buttonByText(wrapper.element, 'รายการใหม่'))
    await flush()
    await expectNoViolations('new list sheet')

    await goTo('settings')
    click(buttonByText(wrapper.element, 'นำเข้าจากของจดเวอร์ชันเดิม'))
    await flush()
    await expectNoViolations('settings with toast')

    const shopping2 = useShoppingStore()
    const list = shopping2.addList({ name: 'ทดสอบ', emoji: '🛒', tone: 'sky' })
    await goTo('shopping', list.id)
    await wrapper.find('[aria-label="แก้ไขข้อมูลรายการ"]').trigger('click')
    await flush()
    await expectNoViolations('edit list sheet')
  })
})
