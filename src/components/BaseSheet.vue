<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import AppIcon from './AppIcon.vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
  }>(),
  {},
)

const emit = defineEmits<{
  (event: 'close'): void
}>()

const titleId = useId()
const panel = ref<HTMLElement | null>(null)
let previousFocus: HTMLElement | null = null
let previousOverflow = ''
let scrollLocked = false

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

function focusableElements(): HTMLElement[] {
  const root = panel.value
  if (!root) return []
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => !element.hasAttribute('hidden') && element.getAttribute('aria-hidden') !== 'true',
  )
}

function lockScroll(): void {
  if (scrollLocked) return
  previousOverflow = document.documentElement.style.overflow
  document.documentElement.style.overflow = 'hidden'
  scrollLocked = true
}

function unlockScroll(): void {
  if (!scrollLocked) return
  document.documentElement.style.overflow = previousOverflow
  scrollLocked = false
}

function restoreFocus(): void {
  if (previousFocus && document.contains(previousFocus)) {
    previousFocus.focus()
  }
  previousFocus = null
}

async function onOpen(): Promise<void> {
  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  lockScroll()
  await nextTick()
  const body = panel.value?.querySelector<HTMLElement>('.sheet-body')
  const bodyFocusable = body
    ? Array.from(body.querySelectorAll<HTMLElement>(FOCUSABLE)).find(
        (element) => !element.hasAttribute('hidden'),
      )
    : undefined
  const target = bodyFocusable ?? focusableElements()[0] ?? panel.value
  target?.focus()
}

function onClose(): void {
  emit('close')
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.stopPropagation()
    onClose()
    return
  }
  if (event.key !== 'Tab') return

  const items = focusableElements()
  if (items.length === 0) {
    event.preventDefault()
    panel.value?.focus()
    return
  }
  const first = items[0]!
  const last = items[items.length - 1]!
  const active = document.activeElement

  if (event.shiftKey) {
    if (active === first || !panel.value?.contains(active)) {
      event.preventDefault()
      last.focus()
    }
  } else if (active === last || !panel.value?.contains(active)) {
    event.preventDefault()
    first.focus()
  }
}

watch(
  () => props.open,
  (open, wasOpen) => {
    if (open) void onOpen()
    else if (wasOpen) {
      unlockScroll()
      restoreFocus()
    }
  },
)

onBeforeUnmount(() => {
  unlockScroll()
})
</script>

<template>
  <Teleport to="body">
    <Transition name="sheet">
      <div v-if="open" class="sheet-layer">
        <div class="sheet-backdrop" aria-hidden="true" @click="onClose" />
        <div
          ref="panel"
          class="sheet-panel"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          tabindex="-1"
          @keydown="onKeydown"
        >
          <div class="sheet-grab" aria-hidden="true" />
          <header class="sheet-head">
            <h2 :id="titleId" class="sheet-title">{{ title }}</h2>
            <button type="button" class="icon-btn sheet-close" aria-label="ปิด" @click="onClose">
              <AppIcon name="close" :size="20" />
            </button>
          </header>
          <div class="sheet-body">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.sheet-layer {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.sheet-backdrop {
  position: absolute;
  inset: 0;
  background: var(--overlay);
  backdrop-filter: blur(2px);
}

.sheet-panel {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 560px;
  max-height: min(88dvh, 760px);
  padding: 10px 20px calc(20px + env(safe-area-inset-bottom));
  overflow: hidden;
  color: var(--ink);
  background: var(--surface);
  border: 1.5px solid var(--line-strong);
  border-bottom: 0;
  border-radius: 26px 26px 0 0;
  box-shadow: 0 -10px 40px var(--shadow-color-strong);
  outline: none;
}

.sheet-panel:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: -4px;
}

.sheet-grab {
  width: 42px;
  height: 5px;
  margin: 0 auto 6px;
  background: var(--line-strong);
  border-radius: 999px;
  opacity: 0.55;
}

.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 2px 0 10px;
}

.sheet-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.24rem;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.01em;
}

.sheet-body {
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 2px 2px 4px;
}

@media (min-width: 720px) {
  .sheet-layer {
    align-items: center;
    padding: 24px;
  }

  .sheet-panel {
    border-bottom: 1.5px solid var(--line-strong);
    border-radius: 24px;
    box-shadow: 0 24px 60px var(--shadow-color-strong);
    padding-bottom: 22px;
  }

  .sheet-grab {
    display: none;
  }
}

.sheet-enter-active,
.sheet-leave-active {
  transition: opacity 0.2s ease;
}

.sheet-enter-active .sheet-panel,
.sheet-leave-active .sheet-panel {
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.sheet-enter-from,
.sheet-leave-to {
  opacity: 0;
}

.sheet-enter-from .sheet-panel,
.sheet-leave-to .sheet-panel {
  transform: translateY(28px);
}

@media (prefers-reduced-motion: reduce) {
  .sheet-enter-active,
  .sheet-leave-active,
  .sheet-enter-active .sheet-panel,
  .sheet-leave-active .sheet-panel {
    transition: none;
  }
}
</style>
