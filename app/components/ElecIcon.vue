<script setup lang="ts">
// Same glyphs FloorPlanCanvas draws for the electrical layer, as small SVGs for the legend and room card.
import type { PlanElecKind } from '~/types/floor-plan'

const props = withDefaults(defineProps<{ kind: PlanElecKind, size?: number, color?: string }>(), { size: 20, color: undefined })
const col = computed(() => props.color ?? elecColor(props.kind))
const rays = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4
  return { x1: Math.cos(a) * 5.5, y1: Math.sin(a) * 5.5, x2: Math.cos(a) * 8.5, y2: Math.sin(a) * 8.5 }
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="-10 -10 20 20" aria-hidden="true" class="shrink-0">
    <g v-if="kind === 'ceiling'" :stroke="col" :fill="col" stroke-linecap="round">
      <circle r="4" stroke="none" />
      <line v-for="(r, i) in rays" :key="i" v-bind="r" stroke-width="1.6" />
    </g>
    <g v-else-if="kind === 'wall'" :stroke="col">
      <line x1="-4" y1="-9" x2="4" y2="-9" stroke-width="2" stroke-linecap="round" />
      <line x1="0" y1="-9" x2="0" y2="-5" stroke-width="2" />
      <circle cy="1.5" r="6.5" :fill="col" stroke="none" />
      <circle cy="1.5" r="2.5" fill="#fff" stroke="none" />
    </g>
    <g v-else-if="kind === 'wardrobe'">
      <rect x="-8" y="-8" width="16" height="16" rx="2.5" :fill="col" />
      <text y="4" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">W</text>
    </g>
    <g v-else-if="kind === 'tube'">
      <path d="M-8 1.5 L8 1.5 L6 7 L-6 7 Z" :fill="col" fill-opacity="0.25" />
      <rect x="-9.8" y="-4" width="19.6" height="5.5" rx="1.2" :fill="col" />
      <rect x="-7.6" y="-2.6" width="15.2" height="2.7" rx="1.3" fill="#fffbeb" />
      <rect x="-9" y="-2.4" width="0.7" height="2.3" fill="#78350f" />
      <rect x="8.3" y="-2.4" width="0.7" height="2.3" fill="#78350f" />
    </g>
    <g v-else-if="kind === 'mirror'" :stroke="col" stroke-width="1.6" stroke-linecap="round">
      <rect x="-8" y="-8" width="16" height="5" rx="2" :fill="col" stroke="none" />
      <line x1="-3" y1="0" x2="-5" y2="5" />
      <line x1="0" y1="0" x2="0" y2="5.5" />
      <line x1="3" y1="0" x2="5" y2="5" />
    </g>
    <g v-else-if="kind === 'foot'">
      <rect x="-9.5" y="-5.5" width="19" height="11" rx="4" :fill="col" />
      <text y="3" text-anchor="middle" font-size="8" font-weight="700" fill="#fff">FL</text>
    </g>
    <g v-else-if="kind === 'fan'" :stroke="col" stroke-width="1.1">
      <rect v-for="a in [-18, 102, 222]" :key="a" x="3.4" y="-1.35" width="6.2" height="2.7" rx="0.7" :fill="col" fill-opacity="0.18" :transform="`rotate(${a})`" />
      <circle r="2.8" fill="var(--ui-bg, #fff)" />
      <circle r="1.5" fill="none" />
    </g>
    <g v-else-if="kind === 'exhaust'" :stroke="col">
      <rect x="-9" y="-9" width="18" height="18" rx="2.2" fill="none" stroke-width="1.6" />
      <circle r="6.8" fill="none" stroke-width="0.9" />
      <path
        v-for="a in [45, 135, 225, 315]"
        :key="a"
        d="M1 -0.7 Q3.9 -3.6 6 -1 Q4.3 0.2 1 0.9 Z"
        :fill="col"
        stroke="none"
        :transform="`rotate(${a})`"
      />
      <circle r="1.4" :fill="col" stroke="none" />
    </g>
    <g v-else-if="kind === 'switch'">
      <rect x="-9" y="-7" width="18" height="14" rx="2.5" :fill="col" />
      <rect x="-5.5" y="-4" width="4" height="8" fill="#fff" />
      <rect x="1.5" y="-4" width="4" height="8" fill="#fff" />
    </g>
    <g v-else-if="kind === 'power'">
      <rect x="-7" y="-10" width="14" height="20" rx="2" :fill="col" />
      <circle cy="-4.3" r="4.8" fill="#fff" />
      <circle cy="-5.9" r="1.3" :fill="col" />
      <circle cx="-1.7" cy="-3" r="1" :fill="col" />
      <circle cx="1.7" cy="-3" r="1" :fill="col" />
      <rect x="-5.4" y="2.6" width="10.8" height="5.6" rx="1" fill="#fff" />
      <text y="7" text-anchor="middle" font-size="4.6" font-weight="800" :fill="col">16A</text>
    </g>
    <g v-else-if="kind === 'socket'">
      <rect x="-8.5" y="-8.5" width="17" height="17" rx="3" :fill="col" />
      <circle r="6.1" fill="#fff" />
      <circle cy="-2.5" r="1.3" :fill="col" />
      <circle cx="-2.3" cy="1.7" r="1.05" :fill="col" />
      <circle cx="2.3" cy="1.7" r="1.05" :fill="col" />
    </g>
    <g v-else-if="kind === 'db'">
      <rect x="-8" y="-9" width="16" height="18" rx="2" fill="#1c1917" :stroke="col" stroke-width="1.6" />
      <path d="M1.2 -6 L-3.3 0.9 L-0.3 0.9 L-1.2 6 L3.3 -0.9 L0.3 -0.9 Z" :fill="col" />
    </g>
    <g v-else :fill="col">
      <path d="M-8 4.5 Q-6 2.5 -5.6 -1 A5.6 5.6 0 0 1 5.6 -1 Q6 2.5 8 4.5 Z" />
      <circle cy="6.5" r="1.7" />
    </g>
  </svg>
</template>
