import { ref } from 'vue'
import { defineStore } from 'pinia'

export interface ToastState {
  message: string
  tone: 'neutral' | 'success' | 'error'
  actionLabel?: string
  onAction?: () => void
  duration: number
}

export interface ShowToastOptions {
  tone?: 'neutral' | 'success' | 'error'
  actionLabel?: string
  onAction?: () => void
  duration?: number
}

const DEFAULT_DURATION = 3000
const ACTION_DURATION = 5000

export const useToastStore = defineStore('toast', () => {
  const toast = ref<ToastState | null>(null)
  let timer: ReturnType<typeof setTimeout> | null = null

  function clearTimer(): void {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  function dismiss(): void {
    clearTimer()
    toast.value = null
  }

  function show(message: string, options: ShowToastOptions = {}): void {
    clearTimer()
    const duration = options.duration ?? (options.onAction ? ACTION_DURATION : DEFAULT_DURATION)
    toast.value = {
      message,
      tone: options.tone ?? 'neutral',
      actionLabel: options.actionLabel,
      onAction: options.onAction,
      duration,
    }
    timer = setTimeout(() => {
      toast.value = null
      timer = null
    }, duration)
  }

  function runAction(): void {
    const action = toast.value?.onAction
    dismiss()
    action?.()
  }

  return { toast, show, dismiss, runAction }
})
