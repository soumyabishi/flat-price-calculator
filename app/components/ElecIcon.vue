<script setup lang="ts">
// Same glyphs FloorPlanCanvas draws for the electrical layer, as small SVGs for the legend and room card.
import type { PlanElecKind } from '~/types/floor-plan'

const props = withDefaults(defineProps<{ kind: PlanElecKind, size?: number }>(), { size: 20 })
const col = computed(() => elecColor(props.kind))
const rays = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4
  return { x1: Math.cos(a) * 5.5, y1: Math.sin(a) * 5.5, x2: Math.cos(a) * 8.5, y2: Math.sin(a) * 8.5 }
})
const blades = [0, 1, 2].map(i => -90 + i * 120)
</script>

<template>
  <svg :width="size" :height="size" viewBox="-10 -10 20 20" aria-hidden="true" class="shrink-0">
    <g v-if="kind === 'ceiling'" :stroke="col" :fill="col" stroke-linecap="round">
      <circle r="4" stroke="none" />
      <line v-for="(r, i) in rays" :key="i" v-bind="r" stroke-width="1.6" />
    </g>
    <g v-else-if="kind === 'wall' || kind === 'wardrobe'" :stroke="col">
      <rect v-if="kind === 'wardrobe'" x="-9" y="-9" width="18" height="18" rx="1" fill="none" stroke-width="1.2" />
      <circle r="5" fill="none" stroke-width="2" />
      <circle r="2" :fill="col" stroke="none" />
    </g>
    <rect v-else-if="kind === 'tube'" x="-9" y="-2.5" width="18" height="5" rx="2.5" :fill="col" />
    <rect v-else-if="kind === 'mirror'" x="-9" y="-3.5" width="18" height="7" rx="3.5" :fill="col" />
    <g v-else-if="kind === 'foot'">
      <rect x="-9.5" y="-5.5" width="19" height="11" rx="4" :fill="col" />
      <text y="3" text-anchor="middle" font-size="8" font-weight="700" fill="#fff">FL</text>
    </g>
    <g v-else-if="kind === 'fan'" :fill="col">
      <ellipse v-for="a in blades" :key="a" cx="5" cy="0" rx="4.5" ry="1.9" :transform="`rotate(${a})`" />
      <circle r="2" />
    </g>
    <g v-else-if="kind === 'exhaust'">
      <circle r="8.5" fill="none" :stroke="col" stroke-width="1.5" />
      <ellipse v-for="a in blades" :key="a" cx="3.6" cy="0" rx="3.4" ry="1.5" :fill="col" :transform="`rotate(${a})`" />
    </g>
    <g v-else-if="kind === 'switch'">
      <rect x="-9" y="-7" width="18" height="14" rx="2.5" :fill="col" />
      <rect x="-5.5" y="-4" width="4" height="8" fill="#fff" />
      <rect x="1.5" y="-4" width="4" height="8" fill="#fff" />
    </g>
    <g v-else-if="kind === 'socket'">
      <circle r="8" :fill="col" />
      <circle cx="-2.8" cy="-0.8" r="1.3" fill="#fff" />
      <circle cx="2.8" cy="-0.8" r="1.3" fill="#fff" />
      <rect x="-0.6" y="2.2" width="1.2" height="2.4" fill="#fff" />
    </g>
    <g v-else-if="kind === 'db'">
      <rect x="-9.5" y="-7" width="19" height="14" rx="2" :fill="col" />
      <text y="3" text-anchor="middle" font-size="8" font-weight="700" fill="#fff">DB</text>
    </g>
    <g v-else :fill="col">
      <path d="M-8 4.5 Q-6 2.5 -5.6 -1 A5.6 5.6 0 0 1 5.6 -1 Q6 2.5 8 4.5 Z" />
      <circle cy="6.5" r="1.7" />
    </g>
  </svg>
</template>
