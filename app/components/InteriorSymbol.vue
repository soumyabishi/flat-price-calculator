<script setup lang="ts">
// An interior-plan point in the side panel: the same symbol the services layers use, plus a keep / move / new / reuse badge.
import type { InteriorPointKind, PlanAcKind, PlanCommKind, PlanElecKind, PlanFfKind, PlanFireKind, PlanWaterKind } from '~/types/floor-plan'

const props = withDefaults(defineProps<{ sym: string, status?: InteriorPointKind, size?: number }>(), { status: 'keep', size: 22 })
const set = computed(() => props.sym.split(':')[0])
const k = computed(() => props.sym.split(':')[1] ?? '')
const badge = computed(() => (props.status === 'keep' ? null : POINT_KINDS[props.status].color))
</script>

<template>
  <span class="relative inline-flex shrink-0" :class="status === 'move' ? 'opacity-60' : ''" :style="{ width: `${size}px`, height: `${size}px` }">
    <ElecIcon v-if="set === 'elec'" :kind="k as PlanElecKind" :size="size" />
    <CommIcon v-else-if="set === 'comm'" :kind="k as PlanCommKind" :size="size" />
    <AcIcon v-else-if="set === 'ac'" :kind="k as PlanAcKind" :size="size" />
    <FireIcon v-else-if="set === 'fire' || set === 'ff'" :kind="k as PlanFireKind | PlanFfKind" :size="size" />
    <WaterIcon v-else-if="set === 'water'" :kind="k as PlanWaterKind" :size="size" />
    <svg v-if="badge" class="absolute -right-1 -top-1" :width="size * 0.5" :height="size * 0.5" viewBox="0 0 12 12" aria-hidden="true">
      <circle cx="6" cy="6" r="5.5" :fill="badge" stroke="var(--ui-bg)" stroke-width="1" />
      <path v-if="status === 'move'" d="M4 4l4 4M8 4l-4 4" stroke="#fff" stroke-width="1.5" stroke-linecap="round" />
      <path v-else-if="status === 'new'" d="M6 3.4v5.2M3.4 6h5.2" stroke="#fff" stroke-width="1.5" stroke-linecap="round" />
      <path v-else d="M8.6 4.6A3 3 0 1 0 9 6.6M8.9 2.9v1.9H7" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  </span>
</template>
