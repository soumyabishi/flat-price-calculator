<script setup lang="ts">
// Details for a room's false ceiling: heights, what each wall gets and why, lights, checks against the
// detectors / sprinkler / AC / fan already in the room, and the quantities to quote from.
import type { PlanData } from '~/types/floor-plan'
import type { CeilSide, CeilingDesign } from '~/utils/ceiling'

const props = defineProps<{ plan: PlanData, design: CeilingDesign }>()
const hot = defineModel<string | null>('hot', { default: null })

const SIDES: CeilSide[] = ['n', 'e', 's', 'w']
const walls = computed(() => SIDES.map(k => ({ k, name: SIDE_NAME[k], mm: props.design.band[k] ?? 0, why: props.design.why[k] })))
const checks = computed(() => ceilingChecks(props.plan, props.design))
const qty = computed(() => ceilingQuantities(props.plan, props.design))
const LEVEL = {
  ok: { icon: 'i-ph-check-circle-fill', color: 'text-success' },
  warn: { icon: 'i-ph-warning-fill', color: 'text-warning' },
  info: { icon: 'i-ph-info-fill', color: 'text-info' },
} as const
</script>

<template>
  <div>
    <section class="p-3">
      <p class="text-xs font-semibold uppercase tracking-wide text-muted">
        Heights
      </p>
      <dl class="mt-2 grid grid-cols-2 gap-2 text-sm">
        <div class="rounded-lg ring ring-default p-2">
          <dt class="text-xs text-muted">
            Centre (slab)
          </dt>
          <dd class="font-semibold text-highlighted tabular-num">
            {{ mmFtIn(SLAB_MM) }} <span class="font-normal text-muted text-xs">{{ SLAB_MM }} mm</span>
          </dd>
        </div>
        <div class="rounded-lg ring ring-default p-2">
          <dt class="text-xs text-muted">
            Band underside
          </dt>
          <dd class="font-semibold text-highlighted tabular-num">
            {{ mmFtIn(bandUnderside(design)) }} <span class="font-normal text-muted text-xs">{{ mmFtIn(design.drop) }} drop</span>
          </dd>
        </div>
      </dl>
      <p class="mt-2 text-xs text-muted">
        {{ design.title }}
      </p>
    </section>

    <section class="p-3">
      <h2 class="text-sm font-semibold text-highlighted mb-2">
        Walls
      </h2>
      <ul class="space-y-1.5 text-sm">
        <li v-for="w in walls" :key="w.k" class="flex gap-2">
          <span
            class="mt-0.5 shrink-0 inline-flex items-center justify-center rounded text-[10px] font-bold size-5"
            :class="w.mm ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300' : 'bg-elevated text-muted'"
          >{{ w.k.toUpperCase() }}</span>
          <div>
            <span class="text-highlighted">{{ w.mm ? `${mmFtIn(w.mm)} band` : 'No band' }}</span>
            <p class="text-xs text-muted">
              {{ w.why }}
            </p>
          </div>
        </li>
      </ul>
    </section>

    <section class="p-3">
      <h2 class="text-sm font-semibold text-highlighted">
        Lights
      </h2>
      <p class="mt-1 mb-2 text-xs text-muted">
        <template v-if="design.cove">
          <span class="inline-block align-middle w-4 border-t-2 border-dashed border-amber-500 me-1" />LED cove strip, warm white, along the band's inner edge ·
        </template>
        Fans stay on their slab hooks.
      </p>
      <ul class="space-y-0.5 text-sm">
        <li
          v-for="l in design.lights"
          :key="l.id"
          class="rounded-md px-1.5 py-1 -mx-1.5 cursor-default"
          :class="hot === `ceil:${l.id}` ? 'bg-elevated' : ''"
          @mouseenter="hot = `ceil:${l.id}`"
          @mouseleave="hot = null"
        >
          <div class="flex items-center gap-2">
            <span class="font-semibold tabular-num shrink-0 text-xs w-6 text-amber-700 dark:text-amber-300">{{ l.id }}</span>
            <span class="text-highlighted" :class="l.k === 'cap' ? 'line-through decoration-muted' : ''">{{ l.label }}</span>
          </div>
          <p class="text-xs text-muted ps-8">
            {{ CEILING_LIGHT_KINDS[l.k].label }}<span v-if="l.note"> · {{ l.note }}</span>
          </p>
        </li>
      </ul>
    </section>

    <section class="p-3">
      <h2 class="text-sm font-semibold text-highlighted mb-2">
        Checks
      </h2>
      <ul class="space-y-2 text-sm">
        <li v-for="(c, i) in checks" :key="i" class="flex gap-2">
          <UIcon :name="LEVEL[c.level].icon" class="size-4 mt-0.5 shrink-0" :class="LEVEL[c.level].color" />
          <div>
            <p class="text-highlighted">
              {{ c.title }}
            </p>
            <p class="text-xs text-muted">
              {{ c.text }}
            </p>
          </div>
        </li>
      </ul>
    </section>

    <section class="p-3">
      <h2 class="text-sm font-semibold text-highlighted mb-2">
        Quantities
      </h2>
      <dl class="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
        <dt class="text-muted">
          Gypsum band
        </dt>
        <dd class="text-right tabular-num text-highlighted">
          {{ qty.bandSqft }} sq ft
        </dd>
        <dt class="text-muted">
          Slab centre (putty + paint)
        </dt>
        <dd class="text-right tabular-num text-highlighted">
          {{ qty.slabSqft }} sq ft
        </dd>
        <template v-if="design.cove">
          <dt class="text-muted">
            Cove + LED strip
          </dt>
          <dd class="text-right tabular-num text-highlighted">
            {{ qty.coveFt }} running ft
          </dd>
        </template>
        <dt class="text-muted">
          Downlights / spots
        </dt>
        <dd class="text-right tabular-num text-highlighted">
          {{ qty.downlights }}
        </dd>
      </dl>
    </section>

    <section v-if="design.notes.length" class="p-3">
      <h2 class="text-sm font-semibold text-highlighted mb-1.5">
        Notes
      </h2>
      <ul class="space-y-1.5 text-sm text-default list-disc ps-4 marker:text-dimmed">
        <li v-for="(n, i) in design.notes" :key="i">
          {{ n }}
        </li>
      </ul>
    </section>
  </div>
</template>
