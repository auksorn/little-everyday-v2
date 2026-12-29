<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    value: number
    label: string
    size?: number
    stroke?: number
    tone?: 'sage' | 'accent' | 'cream'
  }>(),
  { size: 56, stroke: 5.5, tone: 'sage' },
)

const clamped = computed(() => {
  const number = Number(props.value)
  if (!Number.isFinite(number)) return 0
  return Math.min(100, Math.max(0, Math.round(number)))
})

const RADIUS = 20
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const dashOffset = computed(() => CIRCUMFERENCE * (1 - clamped.value / 100))
</script>

<template>
  <div
    class="ring"
    :class="`ring-${tone}`"
    :style="{ width: `${size}px`, height: `${size}px` }"
  >
    <svg
      class="ring-svg"
      viewBox="0 0 48 48"
      role="progressbar"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="clamped"
      :aria-label="label"
    >
      <circle class="ring-track" cx="24" cy="24" :r="RADIUS" fill="none" :stroke-width="stroke" />
      <circle
        class="ring-value"
        cx="24"
        cy="24"
        :r="RADIUS"
        fill="none"
        :stroke-width="stroke"
        stroke-linecap="round"
        :stroke-dasharray="CIRCUMFERENCE"
        :stroke-dashoffset="dashOffset"
        transform="rotate(-90 24 24)"
      />
    </svg>
    <span class="ring-label" aria-hidden="true"><slot /></span>
  </div>
</template>

<style scoped>
.ring {
  position: relative;
  display: inline-grid;
  flex: none;
  place-items: center;
}

.ring-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.ring-track {
  stroke: var(--ring-track);
}

.ring-value {
  stroke: var(--ring-value);
  transition: stroke-dashoffset 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}

.ring-accent .ring-value {
  stroke: var(--accent-strong);
}

.ring-cream .ring-track {
  stroke: rgb(255 255 255 / 0.28);
}

.ring-cream .ring-value {
  stroke: #fff;
}

.ring-label {
  position: relative;
  z-index: 1;
  font-family: var(--font-display);
  font-size: 0.78rem;
  font-weight: 600;
  line-height: 1;
  color: var(--ink);
}

.ring-cream .ring-label {
  color: #fff;
}

@media (prefers-reduced-motion: reduce) {
  .ring-value {
    transition: none;
  }
}
</style>
