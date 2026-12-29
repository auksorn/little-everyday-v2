import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { Settings, ThemeId } from '../types'
import { applyReduceMotion, applyTheme } from '../lib/dom'
import { readJson, STORAGE_KEYS, writeJson } from '../lib/storage'
import { DEFAULT_SETTINGS, sanitizeSettings } from '../lib/themes'
import { markStorageFailure } from './storageStatus'

function loadSettings(): Settings {
  const raw = readJson(STORAGE_KEYS.settings)
  return sanitizeSettings(raw ?? DEFAULT_SETTINGS)
}

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<Settings>(loadSettings())

  function apply(): void {
    applyTheme(settings.value.theme)
    applyReduceMotion(settings.value.reduceMotion)
  }

  function persist(): void {
    if (!writeJson(STORAGE_KEYS.settings, settings.value)) markStorageFailure()
  }

  function setTheme(theme: ThemeId): void {
    const next = sanitizeSettings({ ...settings.value, theme })
    settings.value = next
    apply()
    persist()
  }

  function setReduceMotion(value: boolean): void {
    const next = { ...settings.value, reduceMotion: value === true }
    settings.value = next
    apply()
    persist()
  }

  function replaceSettings(raw: unknown): void {
    settings.value = sanitizeSettings(raw)
    apply()
    persist()
  }

  // Apply on store creation so reloads paint the saved theme immediately.
  apply()

  return {
    settings,
    setTheme,
    setReduceMotion,
    replaceSettings,
    apply,
  }
})
