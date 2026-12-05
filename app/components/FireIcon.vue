<script setup lang="ts">
// Fire alarm, gas and fire fighting symbols as drawn on the plan canvas: alarm devices are discs, gas fittings rounded squares.
import type { PlanFfKind, PlanFireKind } from '~/types/floor-plan'

const props = withDefaults(defineProps<{ kind: PlanFireKind | PlanFfKind, size?: number }>(), { size: 22 })
const k = computed(() => SAFETY_KINDS[props.kind])
// ceiling detectors are discs; sprinklers sit on the wall like the rest, so they're squares too
const round = computed(() => props.kind === 'smoke' || props.kind === 'heat')
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" aria-hidden="true" class="shrink-0">
    <circle v-if="round" cx="12" cy="12" r="11" :fill="k.color" />
    <rect v-else x="1" y="1" width="22" height="22" :rx="k.group === 'gas' ? 5 : 6" :fill="k.color" />
    <path
      :d="SAFETY_ICON[kind]"
      fill="none"
      stroke="#fff"
      :stroke-width="COMM_ICON_STROKE"
      stroke-linecap="round"
      stroke-linejoin="round"
      transform="translate(4.2 4.2) scale(0.65)"
    />
  </svg>
</template>
