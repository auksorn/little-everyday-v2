import type { VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useNotesStore } from '../../src/stores/notes'
import { useShoppingStore } from '../../src/stores/shopping'
import { useTasksStore } from '../../src/stores/tasks'
import {
  buttonByText,
  click,
  flush,
  goTo,
  lastDialog,
  mountApp,
  submit,
  typeInto,
} from './helpers'

let wrapper: VueWrapper | null = null

beforeEach(() => {
  window.location.hash = ''
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  window.location.hash = ''
  vi.restoreAllMocks()
})

describe('ShoppingView + ShoppingDetailView', () => {
  it('runs the full flow: create list, add items, pick, complete and reopen', async () => {
    ;({ wrapper } = await mountApp('shopping'))
    expect(wrapper.text()).toContain('ยังไม่มีรายการซื้อของ')

    click(buttonByText(wrapper.element, 'รายการใหม่'))
    await flush()
    let dialog = lastDialog()
    expect(dialog).not.toBeNull()
    expect(dialog!.textContent).toContain('เพิ่มรายการซื้อของ')
    expect(buttonByText(dialog!, 'สร้างรายการ')!.disabled).toBe(true)

    await typeInto(dialog!.querySelector<HTMLInputElement>('#list-name')!, 'ของกิน')
    expect(buttonByText(dialog!, 'สร้างรายการ')!.disabled).toBe(false)
    submit(dialog!.querySelector<HTMLFormElement>('form'))
    await flush(3)

    const shopping = useShoppingStore()
    expect(shopping.lists).toHaveLength(1)
    expect(lastDialog()).toBeNull()
    expect(wrapper.find('h1.detail-title').text()).toBe('ของกิน')
    expect(window.location.hash).toBe(`#/shopping/${shopping.lists[0]!.id}`)

    // Add two items
    await typeInto(wrapper.find('#new-item').element as HTMLInputElement, 'นมสด')
    submit(wrapper.find('.add-form').element as HTMLFormElement)
    await flush()
    await typeInto(wrapper.find('#new-item').element as HTMLInputElement, 'ไข่ไก่')
    submit(wrapper.find('.add-form').element as HTMLFormElement)
    await flush()

    const itemNames = wrapper.findAll('.item-name').map((node) => node.text())
    expect(itemNames).toEqual(['นมสด', 'ไข่ไก่'])

    // Completion is blocked until everything is picked
    const completeButton = wrapper.find('.complete-area .btn')
    expect(completeButton.attributes('disabled')).toBeDefined()
    expect(wrapper.find('.complete-hint').text()).toContain('เหลืออีก 2 อย่าง')

    const checks = wrapper.findAll('.check-btn')
    await checks[0]!.trigger('click')
    expect(wrapper.findAll('.check-btn[aria-pressed="true"]')).toHaveLength(1)
    expect(wrapper.find('.complete-area .btn').attributes('disabled')).toBeDefined()

    // Pick the remaining pending item
    await wrapper.find('.check-btn[aria-pressed="false"]').trigger('click')
    await flush()
    expect(wrapper.findAll('.check-btn[aria-pressed="true"]')).toHaveLength(2)

    const completeNow = wrapper.find('.complete-area .btn')
    expect(completeNow.attributes('disabled')).toBeUndefined()
    await completeNow.trigger('click')
    await flush()

    expect(wrapper.find('.done-banner').exists()).toBe(true)
    expect(wrapper.find('.done-banner').text()).toContain('ซื้อครบแล้ว')
    expect(wrapper.find('.add-form').exists()).toBe(false)
    expect(shopping.lists[0]!.completedAt).not.toBeNull()

    // Completed lists are hidden behind the history toggle on the list page
    await goTo('shopping')
    expect(wrapper.find('h1.page-title').text()).toBe('รายการซื้อของ')
    expect(wrapper.findAll('.list-card')).toHaveLength(0)
    const toggle = wrapper.find('.history-toggle')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    await toggle.trigger('click')
    expect(wrapper.find('.history-toggle').attributes('aria-expanded')).toBe('true')
    expect(wrapper.findAll('.list-card')).toHaveLength(1)
    expect(wrapper.find('.list-card').text()).toContain('ซื้อครบแล้ว')

    // Reopen from the detail page
    await goTo('shopping', shopping.lists[0]!.id)
    expect(wrapper.find('.done-banner').exists()).toBe(true)
    await wrapper.find('.done-banner button').trigger('click')
    await flush()
    expect(wrapper.find('.done-banner').exists()).toBe(false)
    expect(wrapper.find('.add-form').exists()).toBe(true)
    expect(shopping.lists[0]!.completedAt).toBeNull()
  })

  it('supports undo after deleting an item and clearing picked items', async () => {
    ;({ wrapper } = await mountApp('shopping'))
    const shopping = useShoppingStore()
    const list = shopping.addList({ name: 'ของใช้', emoji: '🧺', tone: 'sage' })
    shopping.addItem(list.id, 'สบู่')
    shopping.addItem(list.id, 'ยาสีฟัน')
    await flush()
    const { navigate } = await import('../../src/composables/useHashRoute')
    navigate('shopping', list.id)
    await flush(3)

    await wrapper.findAll('.item-action.danger')[0]!.trigger('click')
    expect(shopping.lists[0]!.items.map((item) => item.name)).toEqual(['ยาสีฟัน'])
    const toastAction = document.querySelector<HTMLButtonElement>('.toast-action')
    expect(toastAction?.textContent).toContain('เลื่อนกลับ')
    toastAction!.click()
    await flush()
    expect(shopping.lists[0]!.items.map((item) => item.name)).toEqual(['สบู่', 'ยาสีฟัน'])

    await wrapper.findAll('.check-btn')[0]!.trigger('click')
    await flush()
    const clearButton = buttonByText(wrapper.element, 'ล้างที่หยิบแล้ว')
    expect(clearButton).not.toBeNull()
    clearButton!.click()
    await flush()
    expect(shopping.lists[0]!.items).toHaveLength(1)
    document.querySelector<HTMLButtonElement>('.toast-action')!.click()
    await flush()
    expect(shopping.lists[0]!.items).toHaveLength(2)
  })

  it('undo restores only the deleted item and keeps later edits', async () => {
    ;({ wrapper } = await mountApp('shopping'))
    const shopping = useShoppingStore()
    const list = shopping.addList({ name: 'ของใช้', emoji: '🧺', tone: 'sage' })
    shopping.addItem(list.id, 'สบู่')
    shopping.addItem(list.id, 'ยาสีฟัน')
    const { navigate } = await import('../../src/composables/useHashRoute')
    navigate('shopping', list.id)
    await flush(3)

    // Delete the first item, then tick the second one before pressing undo.
    await wrapper.findAll('.item-action.danger')[0]!.trigger('click')
    await flush()
    await wrapper.findAll('.check-btn')[0]!.trigger('click')
    await flush()
    expect(shopping.lists[0]!.items.find((item) => item.name === 'ยาสีฟัน')!.picked).toBe(true)

    document.querySelector<HTMLButtonElement>('.toast-action')!.click()
    await flush()
    const items = shopping.lists[0]!.items
    expect(items.map((item) => item.name)).toEqual(['สบู่', 'ยาสีฟัน'])
    // The pickup made after the deletion is preserved, not rolled back.
    expect(items.find((item) => item.name === 'ยาสีฟัน')!.picked).toBe(true)
  })

  it('renames a list from the meta sheet and deletes it with undo', async () => {
    ;({ wrapper } = await mountApp('shopping'))
    const shopping = useShoppingStore()
    const list = shopping.addList({ name: 'ของกิน', emoji: '🛒', tone: 'sage' })
    const { navigate } = await import('../../src/composables/useHashRoute')
    navigate('shopping', list.id)
    await flush(3)

    await wrapper.find('[aria-label="แก้ไขข้อมูลรายการ"]').trigger('click')
    await flush()
    let dialog = lastDialog()!
    const nameInput = dialog.querySelector<HTMLInputElement>('#meta-name')!
    await typeInto(nameInput, 'ของใช้ในบ้าน')
    submit(dialog.querySelector('form'))
    await flush()
    expect(lastDialog()).toBeNull()
    expect(wrapper.find('h1.detail-title').text()).toBe('ของใช้ในบ้าน')
    expect(shopping.lists[0]!.name).toBe('ของใช้ในบ้าน')

    await wrapper.find('[aria-label="แก้ไขข้อมูลรายการ"]').trigger('click')
    await flush()
    dialog = lastDialog()!
    click(buttonByText(dialog, 'ลบรายการนี้'))
    await flush(3)
    expect(shopping.lists).toHaveLength(0)
    expect(window.location.hash).toBe('#/shopping')
    expect(wrapper.find('h1.page-title').text()).toBe('รายการซื้อของ')

    const undo = document.querySelector<HTMLButtonElement>('.toast-action')
    expect(undo).not.toBeNull()
    undo!.click()
    await flush(3)
    expect(shopping.lists).toHaveLength(1)
    expect(window.location.hash).toBe(`#/shopping/${list.id}`)
  })

  it('edits item quantity and price through the item sheet', async () => {
    ;({ wrapper } = await mountApp('shopping'))
    const shopping = useShoppingStore()
    const list = shopping.addList({ name: 'ของกิน', emoji: '🛒', tone: 'sage' })
    shopping.addItem(list.id, 'นมสด')
    const { navigate } = await import('../../src/composables/useHashRoute')
    navigate('shopping', list.id)
    await flush(3)

    await wrapper.find('[aria-label="แก้ไข นมสด"]').trigger('click')
    await flush()
    const dialog = lastDialog()!
    await typeInto(dialog.querySelector<HTMLInputElement>('#edit-item-qty')!, '3')
    await typeInto(dialog.querySelector<HTMLInputElement>('#edit-item-price')!, '15.5')
    expect(dialog.querySelector('.line-total')!.textContent).toContain('46.5')
    submit(dialog.querySelector('form'))
    await flush()
    const item = shopping.lists[0]!.items[0]!
    expect(item.qty).toBe(3)
    expect(item.unitPrice).toBe(15.5)
    expect(wrapper.find('.item-meta').text()).toContain('3 × ฿15.5')
  })
})

describe('TasksView + TaskDetailView', () => {
  it('creates a goal with due date, adds todos, completes and reopens', async () => {
    ;({ wrapper } = await mountApp('tasks'))
    expect(wrapper.text()).toContain('ยังไม่มีเป้าหมาย')

    click(buttonByText(wrapper.element, 'เป้าหมายใหม่'))
    await flush()
    const dialog = lastDialog()!
    expect(buttonByText(dialog, 'สร้างเป้าหมาย')!.disabled).toBe(true)
    await typeInto(dialog.querySelector<HTMLInputElement>('#goal-title')!, 'งานบ้าน')
    await typeInto(dialog.querySelector<HTMLInputElement>('#goal-due')!, '2026-12-31')
    submit(dialog.querySelector('form'))
    await flush(3)

    const tasks = useTasksStore()
    expect(tasks.goals).toHaveLength(1)
    expect(wrapper.find('h1.detail-title').text()).toBe('งานบ้าน')

    await typeInto(wrapper.find('#new-todo').element as HTMLInputElement, 'ซักผ้า')
    submit(wrapper.find('.todo-form').element as HTMLFormElement)
    await flush()
    await typeInto(wrapper.find('#new-todo').element as HTMLInputElement, 'ถูบ้าน')
    submit(wrapper.find('.todo-form').element as HTMLFormElement)
    await flush()

    expect(wrapper.findAll('.item-name').map((node) => node.text())).toEqual([
      'ซักผ้า',
      'ถูบ้าน',
    ])
    expect(wrapper.find('.complete-area .btn').attributes('disabled')).toBeDefined()

    // Toggle both todos done
    await wrapper.findAll('.check-btn')[0]!.trigger('click')
    await flush()
    await wrapper.findAll('.check-btn')[0]!.trigger('click')
    await flush()
    expect(tasks.goals[0]!.todos.every((todo) => todo.done)).toBe(true)

    const completeButton = wrapper.find('.complete-area .btn')
    expect(completeButton.attributes('disabled')).toBeUndefined()
    await completeButton.trigger('click')
    await flush()
    expect(wrapper.find('.done-banner').exists()).toBe(true)
    expect(wrapper.find('.todo-form').exists()).toBe(false)
    expect(tasks.goals[0]!.completedAt).not.toBeNull()

    await wrapper.find('.done-banner button').trigger('click')
    await flush()
    expect(wrapper.find('.done-banner').exists()).toBe(false)
    expect(wrapper.find('.todo-form').exists()).toBe(true)

    await goTo('tasks')
    expect(wrapper.find('h1.page-title').text()).toBe('งานและเป้าหมาย')
    expect(wrapper.find('.goal-card').text()).toContain('งานบ้าน')
  })

  it('deletes a todo with undo and shows history goals', async () => {
    ;({ wrapper } = await mountApp('tasks'))
    const tasks = useTasksStore()
    const goal = tasks.addGoal({ title: 'ออกกำลังกาย', emoji: '🏃', dueDate: null })
    tasks.addTodo(goal.id, 'วิ่ง 20 นาที')
    tasks.addTodo(goal.id, 'ยืดกล้ามเนื้อ')
    const doneGoal = tasks.addGoal({ title: 'อ่านหนังสือ', emoji: '📚', dueDate: null })
    tasks.addTodo(doneGoal.id, 'อ่าน 10 หน้า')
    const doneTodoId = tasks.getGoal(doneGoal.id)!.todos[0]!.id
    tasks.toggleTodo(doneGoal.id, doneTodoId)
    tasks.completeGoal(doneGoal.id)

    const { navigate } = await import('../../src/composables/useHashRoute')
    navigate('tasks', goal.id)
    await flush(3)

    await wrapper.findAll('.item-action.danger')[0]!.trigger('click')
    await flush()
    expect(tasks.getGoal(goal.id)!.todos).toHaveLength(1)
    document.querySelector<HTMLButtonElement>('.toast-action')!.click()
    await flush()
    expect(tasks.getGoal(goal.id)!.todos).toHaveLength(2)

    await goTo('tasks')
    expect(wrapper.findAll('.goal-card')).toHaveLength(1)
    const toggle = wrapper.find('.history-toggle')
    expect(toggle.text()).toContain('ทำสำเร็จแล้ว')
    await toggle.trigger('click')
    expect(wrapper.findAll('.goal-card')).toHaveLength(2)
    expect(wrapper.find('.goal-card-done').text()).toContain('อ่านหนังสือ')
  })

  it('edits goal metadata and deletes the goal with undo', async () => {
    ;({ wrapper } = await mountApp('tasks'))
    const tasks = useTasksStore()
    const goal = tasks.addGoal({ title: 'งานบ้าน', emoji: '🧹', dueDate: null })
    const { navigate } = await import('../../src/composables/useHashRoute')
    navigate('tasks', goal.id)
    await flush(3)

    await wrapper.find('[aria-label="แก้ไขข้อมูลเป้าหมาย"]').trigger('click')
    await flush()
    let dialog = lastDialog()!
    await typeInto(dialog.querySelector<HTMLInputElement>('#meta-goal-title')!, 'งานบ้านทั้งสัปดาห์')
    await typeInto(dialog.querySelector<HTMLInputElement>('#meta-goal-due')!, '2027-01-05')
    submit(dialog.querySelector('form'))
    await flush()
    expect(wrapper.find('h1.detail-title').text()).toBe('งานบ้านทั้งสัปดาห์')
    expect(tasks.goals[0]!.dueDate).toBe('2027-01-05')

    await wrapper.find('[aria-label="แก้ไขข้อมูลเป้าหมาย"]').trigger('click')
    await flush()
    dialog = lastDialog()!
    click(buttonByText(dialog, 'ลบเป้าหมายนี้'))
    await flush(3)
    expect(tasks.goals).toHaveLength(0)
    expect(window.location.hash).toBe('#/tasks')
    document.querySelector<HTMLButtonElement>('.toast-action')!.click()
    await flush(3)
    expect(tasks.goals).toHaveLength(1)
    expect(window.location.hash).toBe(`#/tasks/${goal.id}`)
  })
})

describe('NotesView', () => {
  it('adds, searches, edits, deletes and restores notes', async () => {
    ;({ wrapper } = await mountApp('notes'))
    expect(wrapper.text()).toContain('ยังไม่มีโน้ต')
    const addButton = buttonByText(wrapper.element, 'เพิ่มโน้ต')!
    expect(addButton.disabled).toBe(true)

    const draft = wrapper.find('#note-draft').element as HTMLTextAreaElement
    await typeInto(draft, 'ซื้อนมให้หมา')
    expect(buttonByText(wrapper.element, 'เพิ่มโน้ต')!.disabled).toBe(false)
    submit(wrapper.find('.composer').element as HTMLFormElement)
    await flush()

    const notes = useNotesStore()
    expect(notes.notes).toHaveLength(1)
    expect(wrapper.find('.note-text').text()).toBe('ซื้อนมให้หมา')
    expect((wrapper.find('#note-draft').element as HTMLTextAreaElement).value).toBe('')
    expect(wrapper.find('.counter').text()).toBe('0/500')

    await typeInto(wrapper.find('#note-draft').element as HTMLTextAreaElement, 'เบอร์ช่างซ่อม 0812345678')
    submit(wrapper.find('.composer').element as HTMLFormElement)
    await flush()
    expect(wrapper.findAll('.note-card')).toHaveLength(2)
    expect(wrapper.findAll('.note-text').map((node) => node.text())).toEqual([
      'เบอร์ช่างซ่อม 0812345678',
      'ซื้อนมให้หมา',
    ])

    // Search with results
    await typeInto(wrapper.find('#note-search').element as HTMLInputElement, 'ช่างซ่อม')
    await flush()
    expect(wrapper.findAll('.note-card')).toHaveLength(1)
    expect(wrapper.find('.note-text').text()).toContain('0812345678')

    // Search with no results
    await typeInto(wrapper.find('#note-search').element as HTMLInputElement, 'ไม่มีอยู่จริง')
    await flush()
    expect(wrapper.findAll('.note-card')).toHaveLength(0)
    expect(wrapper.text()).toContain('ไม่พบโน้ตที่ค้นหา')
    click(buttonByText(wrapper.element, 'ล้างคำค้นหา'))
    await flush()
    expect(wrapper.findAll('.note-card')).toHaveLength(2)

    // Edit the first note
    await wrapper.find('[aria-label^="แก้ไขโน้ต"]').trigger('click')
    await flush()
    const dialog = lastDialog()!
    await typeInto(dialog.querySelector<HTMLTextAreaElement>('#edit-note-text')!, 'เบอร์ช่างซ่อม 0899999999')
    submit(dialog.querySelector('form'))
    await flush()
    expect(lastDialog()).toBeNull()
    expect(notes.notes.some((note) => note.text === 'เบอร์ช่างซ่อม 0899999999')).toBe(true)

    // Delete + undo
    await wrapper.find('[aria-label^="ลบโน้ต"]').trigger('click')
    await flush()
    expect(notes.notes).toHaveLength(1)
    expect(wrapper.findAll('.note-card')).toHaveLength(1)
    document.querySelector<HTMLButtonElement>('.toast-action')!.click()
    await flush()
    expect(notes.notes).toHaveLength(2)
    expect(wrapper.findAll('.note-card')).toHaveLength(2)
  })

  it('disables saving an empty edit and closes the sheet on cancel', async () => {
    ;({ wrapper } = await mountApp('notes'))
    const notes = useNotesStore()
    notes.addNote('ข้อความเดิม')
    await flush(2)

    await wrapper.find('[aria-label^="แก้ไขโน้ต"]').trigger('click')
    await flush()
    const dialog = lastDialog()!
    const textarea = dialog.querySelector<HTMLTextAreaElement>('#edit-note-text')!
    await typeInto(textarea, '   ')
    expect(buttonByText(dialog, 'บันทึก')!.disabled).toBe(true)
    click(buttonByText(dialog, 'ยกเลิก'))
    await flush()
    expect(lastDialog()).toBeNull()
    expect(notes.notes[0]!.text).toBe('ข้อความเดิม')
  })
})

describe('SettingsView', () => {
  it('changes theme and reduce-motion preference and persists them', async () => {
    ;({ wrapper } = await mountApp('settings'))
    const themeButtons = wrapper.findAll('.theme-option')
    expect(themeButtons).toHaveLength(5)
    expect(themeButtons[0]!.attributes('aria-pressed')).toBe('true')

    const night = themeButtons.find((button) => button.text().includes('ดำกลางคืน'))!
    await night.trigger('click')
    expect(night.attributes('aria-pressed')).toBe('true')
    expect(document.documentElement.getAttribute('data-theme')).toBe('night')
    expect(JSON.parse(localStorage.getItem('little-everyday-v2.settings.v1')!)).toEqual({
      theme: 'night',
      reduceMotion: false,
    })

    const toggle = wrapper.find('[role="switch"]')
    expect(toggle.attributes('aria-checked')).toBe('false')
    await toggle.trigger('click')
    expect(wrapper.find('[role="switch"]').attributes('aria-checked')).toBe('true')
    expect(document.documentElement.getAttribute('data-reduce-motion')).toBe('true')
  })

  it('imports legacy v1 data only after confirmation and never touches v1 keys', async () => {
    const legacyNotes = JSON.stringify([
      { id: 'n1', text: 'โน้ตจาก v1', createdAt: 1700000000000, updatedAt: 1700000000000 },
    ])
    localStorage.setItem('khong-jod.notes.v1', legacyNotes)
    ;({ wrapper } = await mountApp('settings'))

    expect(wrapper.find('.legacy-hint.found').exists()).toBe(true)
    click(buttonByText(wrapper.element, 'นำเข้าจากของจดเวอร์ชันเดิม'))
    await flush()
    let dialog = lastDialog()
    expect(dialog).not.toBeNull()
    expect(dialog!.textContent).toContain('พบข้อมูลเหล่านี้ในเครื่อง')
    expect(dialog!.textContent).toContain('1 โน้ต')

    click(buttonByText(dialog!, 'ยกเลิก'))
    await flush()
    expect(useNotesStore().notes).toHaveLength(0)

    click(buttonByText(wrapper.element, 'นำเข้าจากของจดเวอร์ชันเดิม'))
    await flush()
    dialog = lastDialog()!
    click(buttonByText(dialog, 'นำเข้าข้อมูล'))
    await flush()
    expect(useNotesStore().notes.map((note) => note.text)).toEqual(['โน้ตจาก v1'])
    expect(localStorage.getItem('khong-jod.notes.v1')).toBe(legacyNotes)
  })

  it('shows a neutral toast when there is no legacy data', async () => {
    ;({ wrapper } = await mountApp('settings'))
    click(buttonByText(wrapper.element, 'นำเข้าจากของจดเวอร์ชันเดิม'))
    await flush()
    expect(lastDialog()).toBeNull()
    const status = document.querySelector('[role="status"]')
    expect(status?.textContent).toContain('ไม่พบข้อมูลจากของจดเวอร์ชันเดิม')
  })

  it('exports a backup JSON file and re-imports it', async () => {
    ;({ wrapper } = await mountApp('settings'))
    const shopping = useShoppingStore()
    shopping.addList({ name: 'ของกิน', emoji: '🛒', tone: 'sage' })

    const createObjectURL = vi.fn((_blob: Blob) => 'blob:backup')
    const revokeObjectURL = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true })
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true })
    const anchorClick = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})

    click(buttonByText(wrapper.element, 'ส่งออกไฟล์สำรอง'))
    await flush()
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(anchorClick).toHaveBeenCalledTimes(1)
    const blob = createObjectURL.mock.calls[0]![0]
    expect(blob.type).toBe('application/json')
    const text = await blob.text()
    const parsed = JSON.parse(text) as { app: string; data: { shopping: unknown[] } }
    expect(parsed.app).toBe('little-everyday-v2')
    expect(parsed.data.shopping).toHaveLength(1)

    // Wipe data then import the backup file
    shopping.replaceAll([])
    await flush()
    expect(shopping.lists).toHaveLength(0)

    const input = wrapper.find('[data-testid="backup-file"]')
    const file = new File([text], 'backup.json', { type: 'application/json' })
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    await flush(4)
    expect(shopping.lists).toHaveLength(1)
    expect(shopping.lists[0]!.name).toBe('ของกิน')
  })

  it('shows an error toast for an invalid backup file', async () => {
    ;({ wrapper } = await mountApp('settings'))
    const input = wrapper.find('[data-testid="backup-file"]')
    const file = new File(['not json'], 'broken.json', { type: 'application/json' })
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    await flush(4)
    const status = document.querySelector('[role="status"]')
    expect(status?.textContent).toContain('ไฟล์สำรองไม่ใช่ JSON ที่ถูกต้อง')
  })

  it('clears all data after confirmation but keeps the theme', async () => {
    ;({ wrapper } = await mountApp('settings'))
    const shopping = useShoppingStore()
    const tasks = useTasksStore()
    const notes = useNotesStore()
    shopping.addList({ name: 'ของกิน', emoji: '🛒', tone: 'sage' })
    tasks.addGoal({ title: 'งานบ้าน', emoji: '🧹', dueDate: null })
    notes.addNote('โน้ต')
    await flush()

    const night = wrapper
      .findAll('.theme-option')
      .find((button) => button.text().includes('ดำกลางคืน'))!
    await night.trigger('click')
    expect(document.documentElement.getAttribute('data-theme')).toBe('night')

    click(buttonByText(wrapper.element, 'ล้างข้อมูลทั้งหมด'))
    await flush()
    const dialog = lastDialog()!
    expect(dialog.textContent).toContain('ล้างข้อมูลทั้งหมด?')
    click(buttonByText(dialog, 'ล้างข้อมูลทั้งหมด'))
    await flush()
    expect(shopping.lists).toHaveLength(0)
    expect(tasks.goals).toHaveLength(0)
    expect(notes.notes).toHaveLength(0)
    expect(document.documentElement.getAttribute('data-theme')).toBe('night')
    expect(JSON.parse(localStorage.getItem('little-everyday-v2.settings.v1')!)).toEqual({
      theme: 'night',
      reduceMotion: false,
    })
  })
})
