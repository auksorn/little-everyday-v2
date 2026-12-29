import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AppIcon from '../../src/components/AppIcon.vue'
import BaseSheet from '../../src/components/BaseSheet.vue'
import ProgressRing from '../../src/components/ProgressRing.vue'
import ToastHost from '../../src/components/ToastHost.vue'
import { useToastStore } from '../../src/stores/toast'

const wrappers: Array<{ unmount: () => void }> = []

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount()
})

describe('AppIcon', () => {
  it('renders a decorative svg and accepts a label', () => {
    const decorative = mount(AppIcon, { props: { name: 'plus', size: 16 } })
    wrappers.push(decorative)
    const svg = decorative.find('svg')
    expect(svg.attributes('width')).toBe('16')
    expect(svg.attributes('aria-hidden')).toBe('true')
    expect(svg.attributes('focusable')).toBe('false')

    const labelled = mount(AppIcon, { props: { name: 'check', label: 'เสร็จแล้ว' } })
    wrappers.push(labelled)
    expect(labelled.find('svg').attributes('role')).toBe('img')
    expect(labelled.find('svg').attributes('aria-label')).toBe('เสร็จแล้ว')
    expect(labelled.find('svg').attributes('aria-hidden')).toBeUndefined()
  })
})

describe('ProgressRing', () => {
  it('exposes progress semantics and clamps values', () => {
    const ring = mount(ProgressRing, {
      props: { value: 50, label: 'หยิบแล้ว 1 จาก 2', size: 64 },
      slots: { default: '1/2' },
    })
    wrappers.push(ring)
    expect(ring.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('50')
    expect(ring.find('[role="progressbar"]').attributes('aria-label')).toBe('หยิบแล้ว 1 จาก 2')
    expect(ring.text()).toContain('1/2')

    const over = mount(ProgressRing, { props: { value: 140, label: 'เกิน' } })
    wrappers.push(over)
    expect(over.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('100')
    const under = mount(ProgressRing, { props: { value: Number.NaN, label: 'ไม่ใช่ตัวเลข' } })
    wrappers.push(under)
    expect(under.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('0')
  })
})

describe('BaseSheet', () => {
  function mountHost(initialOpen = false) {
    const open = ref(initialOpen)
    const onClose = vi.fn(() => {
      open.value = false
    })
    const Host = defineComponent({
      setup() {
        return () =>
          h('div', [
            h('button', { id: 'trigger', type: 'button' }, 'เปิด'),
            h(
              BaseSheet,
              { open: open.value, title: 'ทดสอบชีต', onClose },
              {
                default: () => [
                  h('button', { id: 'inside', type: 'button' }, 'ปุ่มใน'),
                  h('input', { id: 'field', 'aria-label': 'ช่องกรอก' }),
                ],
              },
            ),
          ])
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })
    wrappers.push(wrapper)
    return { wrapper, open, onClose }
  }

  it('renders an accessible modal dialog focused inside and locks scroll', async () => {
    const { wrapper, open } = mountHost()
    expect(document.querySelector('[role="dialog"]')).toBeNull()

    open.value = true
    await nextTick()
    await nextTick()

    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!
    expect(dialog).toBeTruthy()
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    const labelledBy = dialog.getAttribute('aria-labelledby')!
    expect(document.getElementById(labelledBy)?.textContent).toBe('ทดสอบชีต')
    expect(dialog.textContent).toContain('ทดสอบชีต')
    expect(document.activeElement?.id).toBe('inside')
    expect(document.documentElement.style.overflow).toBe('hidden')

    wrapper.unmount()
    wrappers.pop()
    document.documentElement.style.overflow = ''
    await nextTick()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  it('closes on Escape and backdrop click, then restores focus', async () => {
    const { wrapper, open, onClose } = mountHost()
    const trigger = wrapper.find('#trigger')
    ;(trigger.element as HTMLElement).focus()

    open.value = true
    await nextTick()
    await nextTick()
    expect(document.activeElement?.id).toBe('inside')

    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    )
    await nextTick()
    await nextTick()
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(open.value).toBe(false)
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement?.id).toBe('trigger')
    expect(document.documentElement.style.overflow).toBe('')

    open.value = true
    await nextTick()
    await nextTick()
    const backdrop = document.querySelector<HTMLElement>('.sheet-backdrop')!
    backdrop.click()
    await nextTick()
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('traps Tab and Shift+Tab inside the dialog', async () => {
    const { wrapper, open } = mountHost()
    open.value = true
    await nextTick()
    await nextTick()
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!
    const field = document.querySelector<HTMLElement>('#field')!
    const closeButton = dialog.querySelector<HTMLElement>('.sheet-close')!

    field.focus()
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    expect(document.activeElement).toBe(closeButton)

    closeButton.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }),
    )
    expect(document.activeElement).toBe(field)
    expect(wrapper.find('#trigger').exists()).toBe(true)
  })

  it('does not close on non-Escape keys', async () => {
    const { open, onClose } = mountHost()
    open.value = true
    await nextTick()
    await nextTick()
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'a', bubbles: true }),
    )
    expect(onClose).not.toHaveBeenCalled()
  })
})

describe('ToastHost', () => {
  it('renders the toast, runs the action and supports dismissing', async () => {
    setActivePinia(createPinia())
    const store = useToastStore()
    const onAction = vi.fn()
    const wrapper = mount(ToastHost, { attachTo: document.body })
    wrappers.push(wrapper)

    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    store.show('ลบ "นมสด" แล้ว', { actionLabel: 'เลื่อนกลับ', onAction })
    await nextTick()

    const status = wrapper.find('[role="status"]')
    expect(status.exists()).toBe(true)
    expect(status.text()).toContain('ลบ "นมสด" แล้ว')
    const action = wrapper.find('.toast-action')
    expect(action.text()).toBe('เลื่อนกลับ')

    await action.trigger('click')
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(store.toast).toBeNull()
    await nextTick()
    expect(wrapper.find('[role="status"]').exists()).toBe(false)

    store.show('ผิดพลาด', { tone: 'error', duration: 4000 })
    await nextTick()
    expect(wrapper.find('.toast-error').exists()).toBe(true)
    await wrapper.find('.toast-close').trigger('click')
    expect(store.toast).toBeNull()
    store.dismiss()
  })
})
