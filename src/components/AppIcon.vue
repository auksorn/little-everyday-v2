<script setup lang="ts">
import { computed } from 'vue'
import { ICONS, type IconName } from './icons'

const props = withDefaults(
  defineProps<{
    name: IconName
    size?: number | string
    label?: string
    strokeWidth?: number
  }>(),
  { size: 20, label: '', strokeWidth: 1.9 },
)

const def = computed(() => ICONS[props.name] ?? { paths: [] })
const decorative = computed(() => !props.label)
</script>

<template>
  <svg
    class="app-icon"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
    :aria-hidden="decorative ? 'true' : undefined"
    :aria-label="decorative ? undefined : label"
    :role="decorative ? undefined : 'img'"
    focusable="false"
  >
    <rect v-if="name === 'tasks'" x="4" y="4" width="16" height="16" rx="4" />
    <rect v-if="name === 'calendar'" x="3.5" y="5" width="17" height="15.5" rx="3.2" />
    <circle
      v-for="(circle, index) in def.circles"
      :key="`c-${index}`"
      :cx="circle[0]"
      :cy="circle[1]"
      :r="circle[2]"
    />
    <path v-for="(d, index) in def.paths" :key="`p-${index}`" :d="d" />
  </svg>
</template>

<style scoped>
.app-icon {
  display: inline-block;
  flex: none;
  vertical-align: middle;
}
</style>
