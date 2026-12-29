import { afterEach } from 'vitest'

afterEach(() => {
  localStorage.clear()
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.removeAttribute('data-reduce-motion')
  document.documentElement.style.colorScheme = ''
  document.documentElement.style.overflow = ''
})
