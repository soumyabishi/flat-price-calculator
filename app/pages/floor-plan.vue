<script setup lang="ts">
import planJson from '~/data/flat06-plan.json'
import type { PlanData } from '~/types/floor-plan'

useHead({
  title: 'FlatBuy — Flat 06 Floor Plan',
  meta: [
    { name: 'description', content: 'Interactive typical floor plan of Flat 06, Block F, Rajapushpa Imperia — dimensions in millimetres, electrical and fire points, room by room.' },
  ],
})

const plan = planJson as unknown as PlanData

const selected = ref<string | null>(null)
const showDims = ref(true)
const showMep = ref(false)
const showFurniture = ref(false)
const showContext = ref(true)
const units = ref<'ftin' | 'mm'>('ftin')
const view = ref<{ zoomIn: () => void, zoomOut: () => void, fit: () => void, reveal: (id: string, bottomInset: number) => void } | null>(null)
const layersOpen = ref(false)
const sheet = ref<HTMLElement | null>(null)

const room = computed(() => plan.rooms.find(r => r.id === selected.value) ?? null)

// on phones the room card sits over the bottom of the plan: move the plan so the tapped room stays in view
watch(selected, async (id) => {
  if (!id) return
  await nextTick()
  if (!sheet.value || window.matchMedia('(min-width: 640px)').matches) return
  const main = sheet.value.parentElement!.getBoundingClientRect()
  view.value?.reveal(id, main.bottom - sheet.value.getBoundingClientRect().top)
})

const SHEETS = [
  { key: 'e', label: 'Electrical', color: '#d97706' },
  { key: 'p', label: 'Power & AC', color: '#2563eb' },
  { key: 'f', label: 'Fire alarm & LPG', color: '#dc2626' },
] as const

const roomMep = computed(() => {
  if (!room.value) return []
  const pts = plan.mep.filter(m => m.r === room.value!.mep)
  return SHEETS.map(sh => ({ ...sh, labels: pts.filter(m => m.s === sh.key).map(m => m.l) })).filter(g => g.labels.length)
})

// sizes and area come from the architect's figured dimensions, not the drawn geometry
const mm = computed(() => {
  if (!room.value) return ''
  const [w, h] = room.value.clear
  return `${w.toLocaleString('en-IN')} × ${h.toLocaleString('en-IN')} mm`
})

const area = computed(() => {
  if (!room.value) return ''
  const [w, h] = room.value.clear
  return `${Math.round((w * h) / 1e6 * 10.7639)} sq ft`
})
</script>

<template>
  <div class="h-dvh flex flex-col overflow-hidden bg-default text-default">
    <header class="shrink-0 border-b border-default px-2 sm:px-4 py-2 flex flex-wrap items-center gap-x-5 gap-y-2">
      <div class="flex items-center gap-1 sm:gap-2 min-w-0 flex-1 sm:flex-none">
        <UButton to="/interiors" variant="ghost" color="neutral" size="sm" icon="i-ph-arrow-left" aria-label="Back to interiors" />
        <div class="min-w-0">
          <h1 class="text-base sm:text-lg font-bold text-highlighted leading-tight truncate">
            Flat 06 — Typical Floor Plan
          </h1>
          <p class="text-xs text-muted truncate">
            Block F<span class="hidden sm:inline">, Rajapushpa Imperia</span> · 1,720 sft · <span class="sm:hidden">tap</span><span class="hidden sm:inline">click</span> a room
          </p>
        </div>
      </div>

      <!-- phones: the layer switches fold behind this button -->
      <div class="flex items-center gap-1 sm:hidden">
        <UButton
          icon="i-ph-stack"
          :color="layersOpen ? 'primary' : 'neutral'"
          :variant="layersOpen ? 'soft' : 'outline'"
          size="sm"
          aria-label="Layers"
          :aria-expanded="layersOpen"
          aria-controls="plan-layers"
          @click="layersOpen = !layersOpen"
        />
        <UButton icon="i-ph-arrows-in" color="neutral" variant="outline" size="sm" aria-label="Fit plan" @click="view?.fit()" />
        <ColorModeButton />
      </div>

      <div
        id="plan-layers"
        class="w-full sm:w-auto flex-col items-start gap-3 pb-1 sm:pb-0 sm:flex sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-2"
        :class="layersOpen ? 'flex' : 'hidden'"
      >
        <div class="flex items-center gap-3">
          <USwitch v-model="showDims" label="Dimensions" />
          <div class="inline-flex rounded-md border border-default p-0.5" role="group" aria-label="Dimension units">
            <UButton size="xs" :color="units === 'ftin' ? 'primary' : 'neutral'" :variant="units === 'ftin' ? 'solid' : 'ghost'" :aria-pressed="units === 'ftin'" @click="units = 'ftin'">
              ft-in
            </UButton>
            <UButton size="xs" :color="units === 'mm' ? 'primary' : 'neutral'" :variant="units === 'mm' ? 'solid' : 'ghost'" :aria-pressed="units === 'mm'" @click="units = 'mm'">
              mm
            </UButton>
          </div>
        </div>
        <USwitch v-model="showMep" label="Electrical & fire points" />
        <USwitch v-model="showFurniture" label="Architect's furniture" />
        <USwitch v-model="showContext" label="Corridor & neighbours" />
      </div>

      <div class="ms-auto hidden sm:flex items-center gap-1">
        <UButton icon="i-ph-minus" color="neutral" variant="outline" size="sm" aria-label="Zoom out" @click="view?.zoomOut()" />
        <UButton icon="i-ph-plus" color="neutral" variant="outline" size="sm" aria-label="Zoom in" @click="view?.zoomIn()" />
        <UButton icon="i-ph-arrows-in" color="neutral" variant="outline" size="sm" aria-label="Fit plan" @click="view?.fit()" />
        <ColorModeButton />
      </div>
    </header>

    <main class="relative flex-1 min-h-0">
      <div class="absolute inset-0">
        <FloorPlanCanvas
          ref="view"
          :plan="plan"
          :selected="selected"
          :show-dims="showDims"
          :show-mep="showMep"
          :show-furniture="showFurniture"
          :show-context="showContext"
          :units="units"
          @select="selected = $event"
        />
      </div>

      <aside
        v-if="room || showMep"
        ref="sheet"
        class="absolute z-10 flex flex-col gap-3 overflow-y-auto pointer-events-none
               inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] max-h-[45%]
               sm:inset-x-auto sm:right-3 sm:top-3 sm:bottom-auto sm:w-80 sm:max-h-[calc(100%-1.5rem)]"
      >
        <UCard v-if="room" class="pointer-events-auto shadow-lg ring ring-default bg-default/95 backdrop-blur">
          <div class="flex items-start justify-between gap-2">
            <h2 class="text-lg font-bold text-highlighted leading-tight">
              {{ room.name }}
            </h2>
            <UButton icon="i-ph-x" color="neutral" variant="ghost" size="xs" aria-label="Clear selection" @click="selected = null" />
          </div>
          <dl class="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt class="text-muted">Size</dt>
            <dd class="tabular-num">{{ room.size }}</dd>
            <dt class="text-muted">Clear</dt>
            <dd class="tabular-num">{{ mm }}</dd>
            <dt class="text-muted">Area</dt>
            <dd class="tabular-num">≈ {{ area }}</dd>
          </dl>
          <div v-if="roomMep.length" class="mt-4">
            <h3 class="text-sm font-semibold text-highlighted mb-2">Service points</h3>
            <div v-for="g in roomMep" :key="g.key" class="mb-2">
              <div class="flex items-center gap-2 text-xs text-muted mb-1">
                <span class="size-2 rounded-full" :style="{ background: g.color }" />{{ g.label }}
              </div>
              <div class="flex flex-wrap gap-1">
                <UBadge v-for="l in g.labels" :key="l" color="neutral" variant="subtle" size="sm">{{ l }}</UBadge>
              </div>
            </div>
          </div>
          <p class="mt-4 text-xs text-muted">
            Furniture layouts for this room will open here.
          </p>
        </UCard>

        <UCard v-if="showMep" class="pointer-events-auto shadow-lg ring ring-default bg-default/95 backdrop-blur">
          <h3 class="text-sm font-semibold text-highlighted mb-2">Point legend</h3>
          <ul class="space-y-1 text-sm">
            <li v-for="sh in SHEETS" :key="sh.key" class="flex items-center gap-2">
              <span class="size-2.5 rounded-full" :style="{ background: sh.color }" />{{ sh.label }}
            </li>
          </ul>
          <p class="mt-2 text-xs text-muted">
            Positions are the labels on the MEP drawings, accurate to about ±300 mm. Heights aren't on the drawings.
          </p>
        </UCard>
      </aside>
    </main>
  </div>
</template>
