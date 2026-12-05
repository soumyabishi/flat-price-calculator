<script setup lang="ts">
// The phone / TV / internet / intercom tiles and the junction panel, as drawn on the plan canvas.
import type { PlanCommKind } from '~/types/floor-plan'

const props = withDefaults(defineProps<{ kind: PlanCommKind | 'junction', size?: number }>(), { size: 22 })
const junction = computed(() => props.kind === 'junction')
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" aria-hidden="true" class="shrink-0">
    <rect
      x="1"
      y="1"
      width="22"
      height="22"
      :rx="junction ? 4 : 6"
      :fill="junction ? COMM_JUNCTION_FILL : COMM_KINDS[kind as PlanCommKind].color"
      :stroke="junction ? COMM_ROUTE_COLOR : 'none'"
      :stroke-width="junction ? 2 : 0"
    />
    <path
      :d="COMM_ICON[kind]"
      fill="none"
      stroke="#fff"
      :stroke-width="COMM_ICON_STROKE"
      stroke-linecap="round"
      stroke-linejoin="round"
      :transform="junction ? 'translate(4 4) scale(0.667)' : 'translate(4.2 4.2) scale(0.65)'"
    />
  </svg>
</template>
