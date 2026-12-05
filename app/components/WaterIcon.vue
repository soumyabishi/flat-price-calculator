<script setup lang="ts">
// Plumbing symbols as drawn on the plan canvas.
import type { PlanWaterKind } from '~/types/floor-plan'

withDefaults(defineProps<{ kind: PlanWaterKind, size?: number }>(), { size: 22 })
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" aria-hidden="true" class="shrink-0">
    <circle v-if="kind === 'ft'" cx="12" cy="12" r="11" :fill="WATER_KINDS[kind].color" />
    <rect v-else x="1" y="1" width="22" height="22" rx="6" :fill="WATER_KINDS[kind].color" />
    <path
      :d="WATER_ICON[kind]"
      fill="none"
      stroke="#fff"
      :stroke-width="COMM_ICON_STROKE"
      stroke-linecap="round"
      stroke-linejoin="round"
      transform="translate(4.2 4.2) scale(0.65)"
    />
  </svg>
</template>
