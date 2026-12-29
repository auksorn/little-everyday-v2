<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import { useToastStore } from '../stores/toast'

const store = useToastStore()

const icon = computed(() => {
  const tone = store.toast?.tone
  if (tone === 'success') return 'check'
  if (tone === 'error') return 'alert'
  return 'sparkles'
})
</script>

<template>
  <div class="toast-host">
    <Transition name="toast">
      <div
        v-if="store.toast"
        class="toast"
        :class="[`toast-${store.toast.tone}`]"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <span class="toast-icon" aria-hidden="true">
          <AppIcon :name="icon" :size="18" />
        </span>
        <p class="toast-msg">{{ store.toast.message }}</p>
        <button
          v-if="store.toast.actionLabel"
          type="button"
          class="toast-action"
          @click="store.runAction()"
        >
          {{ store.toast.actionLabel }}
        </button>
        <button
          type="button"
          class="toast-close"
          aria-label="ปิดการแจ้งเตือน"
          @click="store.dismiss()"
        >
          <AppIcon name="close" :size="16" />
        </button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.toast-host {
  position: fixed;
  right: 0;
  bottom: calc(84px + env(safe-area-inset-bottom));
  left: 0;
  z-index: 90;
  display: flex;
  justify-content: center;
  padding: 0 14px;
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  max-width: 480px;
  min-height: 52px;
  padding: 8px 8px 8px 14px;
  color: var(--toast-ink);
  background: var(--toast-bg);
  border: 1.5px solid var(--toast-bg);
  border-radius: 16px;
  box-shadow: 4px 4px 0 var(--shadow-color-strong);
  pointer-events: auto;
}

.toast-icon {
  display: inline-grid;
  flex: none;
  color: var(--toast-icon);
}

.toast-msg {
  flex: 1;
  margin: 0;
  font-size: 0.92rem;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.toast-action {
  flex: none;
  min-height: 38px;
  padding: 6px 12px;
  font: inherit;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--toast-action-ink);
  background: var(--toast-action-bg);
  border: 0;
  border-radius: 10px;
  cursor: pointer;
}

.toast-close {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 38px;
  height: 38px;
  padding: 0;
  color: inherit;
  background: transparent;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
  opacity: 0.75;
}

.toast-close:hover {
  opacity: 1;
}

.toast-action:focus-visible,
.toast-close:focus-visible {
  outline: 2px solid var(--toast-action-bg);
  outline-offset: 2px;
}

.toast-enter-active,
.toast-leave-active {
  transition:
    transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.2s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(14px) scale(0.98);
}

@media (min-width: 900px) {
  .toast-host {
    bottom: 28px;
    justify-content: flex-end;
    padding: 0 28px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .toast-enter-active,
  .toast-leave-active {
    transition: none;
  }
}
</style>
