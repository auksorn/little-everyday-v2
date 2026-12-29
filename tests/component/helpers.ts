import { mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { nextTick } from 'vue'
import App from '../../src/App.vue'
import { navigate, type Page } from '../../src/composables/useHashRoute'
import { storageAvailable } from '../../src/stores/storageStatus'

export async function flush(times = 2): Promise<void> {
  for (let index = 0; index < times; index += 1) {
    await nextTick()
  }
}

export async function mountApp(
  page: Page = 'home',
  id: string | null = null,
): Promise<{ wrapper: VueWrapper; pinia: Pinia }> {
  const pinia = createPinia()
  setActivePinia(pinia)
  storageAvailable.value = true
  navigate(page, id)
  const wrapper = mount(App, {
    attachTo: document.body,
    global: { plugins: [pinia] },
  })
  await flush()
  return { wrapper, pinia }
}

export async function goTo(page: Page, id: string | null = null): Promise<void> {
  navigate(page, id)
  await flush(3)
}

export async function typeInto(
  element: HTMLInputElement | HTMLTextAreaElement,
  value: string,
): Promise<void> {
  element.value = value
  element.dispatchEvent(new Event('input', { bubbles: true }))
  await flush()
}

export function click(element: Element | null): void {
  if (!element) throw new Error('click target not found')
  ;(element as HTMLElement).click()
}

export function buttonByText(root: ParentNode, text: string): HTMLButtonElement | null {
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button'))
  return buttons.find((button) => button.textContent?.replace(/\s+/g, ' ').trim().includes(text)) ?? null
}

export function submit(form: HTMLFormElement | null): void {
  if (!form) throw new Error('form not found')
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
}

export function lastDialog(): HTMLElement | null {
  const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"]')
  return dialogs.length > 0 ? dialogs[dialogs.length - 1]! : null
}
