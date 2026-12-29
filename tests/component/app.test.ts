import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import { storageAvailable } from '../../src/stores/storageStatus'
import { useToastStore } from '../../src/stores/toast'
import { STORAGE_KEYS } from '../../src/lib/storage'
import { flush, goTo, mountApp } from './helpers'

let wrapper: VueWrapper | null = null

beforeEach(() => {
  window.location.hash = ''
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  window.location.hash = ''
  storageAvailable.value = true
})

describe('App shell', () => {
  it('renders the skip link, brand, primary navigation and welcome state', async () => {
    ;({ wrapper } = await mountApp('home'))

    const skip = wrapper.find('a.skip-link')
    expect(skip.attributes('href')).toBe('#main')
    expect(wrapper.find('main#main').attributes('tabindex')).toBe('-1')

    expect(wrapper.find('.brand .brand-name').text()).toBe('ของจด')
    expect(wrapper.find('.brand-mark').attributes('aria-hidden')).toBe('true')

    const topLinks = wrapper.findAll('.topnav a')
    const bottomLinks = wrapper.findAll('.mobile-nav a')
    expect(topLinks.map((link) => link.attributes('href'))).toEqual([
      '#/home',
      '#/shopping',
      '#/tasks',
      '#/notes',
    ])
    expect(bottomLinks).toHaveLength(4)
    for (const link of topLinks) {
      expect(link.attributes('aria-current')).toBe(link.attributes('href') === '#/home' ? 'page' : undefined)
    }
    for (const link of bottomLinks) {
      expect(link.attributes('aria-current')).toBe(link.attributes('href') === '#/home' ? 'page' : undefined)
    }

    expect(wrapper.find('.top-settings').attributes('aria-label')).toBe('ตั้งค่า')
    expect(wrapper.find('.top-settings').attributes('aria-current')).toBeUndefined()

    expect(wrapper.find('h1#home-greeting').exists()).toBe(true)
    expect(wrapper.find('.welcome').exists()).toBe(true)
    expect(wrapper.find('.welcome').text()).toContain('สมุดเล่มนี้ยังว่างอยู่')
    expect(document.title).toContain('ของจด')
  })

  it('switches views when the route changes and keeps aria-current in sync', async () => {
    ;({ wrapper } = await mountApp('home'))

    await goTo('shopping')
    expect(wrapper.find('.topnav a[href="#/shopping"]').attributes('aria-current')).toBe('page')
    expect(wrapper.find('.mobile-nav a[href="#/shopping"]').attributes('aria-current')).toBe('page')
    expect(wrapper.find('.topnav a[href="#/home"]').attributes('aria-current')).toBeUndefined()
    expect(wrapper.find('h1').text()).toContain('รายการซื้อของ')
    expect(document.title).toContain('ซื้อของ')

    await goTo('tasks')
    expect(wrapper.find('h1').text()).toContain('งานและเป้าหมาย')
    expect(wrapper.find('.topnav a[href="#/tasks"]').attributes('aria-current')).toBe('page')

    await goTo('notes')
    expect(wrapper.find('h1').text()).toBe('โน้ต')
    expect(wrapper.find('.topnav a[href="#/notes"]').attributes('aria-current')).toBe('page')

    await goTo('settings')
    expect(wrapper.find('h1').text()).toContain('ตั้งค่าของจด')
    expect(wrapper.find('.top-settings').attributes('aria-current')).toBe('page')
    expect(document.title).toContain('ตั้งค่า')
  })

  it('shows the storage warning banner only when storage is unavailable', async () => {
    ;({ wrapper } = await mountApp('home'))
    expect(wrapper.find('.banner').exists()).toBe(false)

    storageAvailable.value = false
    await nextTick()
    const banner = wrapper.find('.banner')
    expect(banner.exists()).toBe(true)
    expect(banner.attributes('role')).toBe('status')
    expect(banner.text()).toContain('ปิดการบันทึกข้อมูล')

    storageAvailable.value = true
    await nextTick()
    expect(wrapper.find('.banner').exists()).toBe(false)
  })

  it('applies the saved theme and reduce-motion preference on startup', async () => {
    localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({ theme: 'night', reduceMotion: true }),
    )
    ;({ wrapper } = await mountApp('home'))
    expect(document.documentElement.getAttribute('data-theme')).toBe('night')
    expect(document.documentElement.getAttribute('data-reduce-motion')).toBe('true')
  })

  it('renders an empty state for unknown shopping list and goal ids', async () => {
    ;({ wrapper } = await mountApp('shopping', 'missing-id'))
    expect(wrapper.text()).toContain('ไม่พบรายการนี้')

    await goTo('tasks', 'missing-id')
    expect(wrapper.text()).toContain('ไม่พบเป้าหมายนี้')
  })

  it('hosts toasts triggered by views', async () => {
    ;({ wrapper } = await mountApp('notes'))
    const toast = useToastStore()
    toast.show('ทดสอบข้อความ', { tone: 'success' })
    await flush()
    const status = wrapper.find('[role="status"]')
    expect(status.exists()).toBe(true)
    expect(status.text()).toContain('ทดสอบข้อความ')
    toast.dismiss()
  })

  it('follows hashchange events fired by in-page links', async () => {
    ;({ wrapper } = await mountApp('home'))
    expect(wrapper.find('.top-settings').attributes('href')).toBe('#/settings')
    window.location.hash = '#/settings'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    await flush(4)
    expect(wrapper.find('h1').text()).toContain('ตั้งค่าของจด')
    expect(wrapper.find('.top-settings').attributes('aria-current')).toBe('page')
  })
})
