<script setup lang="ts">
// AC and geyser symbols as drawn on the plan canvas.
import type { PlanAcKind } from '~/types/floor-plan'

withDefaults(defineProps<{ kind: PlanAcKind, size?: number }>(), { size: 22 })
</script>

<template>
  <!-- switches use the light-switch symbol, coloured like their AC / geyser -->
  <ElecIcon v-if="kind === 'acsw' || kind === 'gsw'" kind="switch" :size="size" :color="AC_KINDS[kind].color" />
  <svg
    v-else
    :width="size" :height="size" viewBox="0 0 24 24" aria-hidden="true" class="shrink-0">
    <rect x="1" y="1" width="22" height="22" rx="6" :fill="AC_KINDS[kind].color" />
    <path
      :d="AC_ICON[kind]"
      fill="none"
      stroke="#fff"
      :stroke-width="COMM_ICON_STROKE"
      stroke-linecap="round"
      stroke-linejoin="round"
      transform="translate(4.2 4.2) scale(0.65)"
    />
  </svg>
</template>
