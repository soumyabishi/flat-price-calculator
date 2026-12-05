<script setup lang="ts">
import planJson from '~/data/flat06-plan.json'
import type { PlanCommKind, PlanData, PlanElecKind } from '~/types/floor-plan'

useHead({
  title: 'FlatBuy — Flat 06 Floor Plan',
  meta: [
    { name: 'description', content: 'Interactive typical floor plan of Flat 06, Block F, Rajapushpa Imperia — dimensions in millimetres, electrical and fire points, room by room.' },
  ],
})

const plan = planJson as unknown as PlanData

const selected = ref<string | null>(null)
const showDims = ref(true)
const showLabels = ref(true)
const showMep = ref(false)
const showComm = ref(false)
const showElec = ref(false)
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

// phone / TV / internet / intercom outlets in the selected room, grouped by the plate they share and the wall they're on
const roomComm = computed(() => {
  if (!room.value || !plan.comm) return []
  const [rx = 0, ry = 0, rw = 0, rh = 0] = room.value.rect
  const pts = plan.comm.outlets.filter(o => o.room === room.value!.id)
  const groups: { kinds: PlanCommKind[], wall: string, x: number, y: number }[] = []
  for (const o of pts) {
    const g = groups.find(g => Math.hypot(g.x - o.x, g.y - o.y) < 40)
    if (g) {
      g.kinds.push(o.k)
      continue
    }
    const gaps = { north: o.y - ry, south: ry + rh - o.y, west: o.x - rx, east: rx + rw - o.x }
    const wall = (Object.keys(gaps) as (keyof typeof gaps)[]).reduce((a, b) => (gaps[a] <= gaps[b] ? a : b))
    groups.push({ kinds: [o.k], wall, x: o.x, y: o.y })
  }
  return groups
})
const commCounts = computed(() => {
  const n: Partial<Record<PlanCommKind, number>> = {}
  for (const o of plan.comm?.outlets ?? []) n[o.k] = (n[o.k] ?? 0) + 1
  return n
})

// lights, fans, boards and sockets in the selected room, one row per kind
const ELEC_ORDER: PlanElecKind[] = ['ceiling', 'wall', 'tube', 'mirror', 'foot', 'wardrobe', 'fan', 'exhaust', 'switch', 'socket', 'db', 'buzzer', 'bell']
const roomElec = computed(() => {
  if (!room.value || !plan.elec) return []
  const pts = plan.elec.points.filter(e => e.room === room.value!.id)
  return ELEC_ORDER.map((k) => {
    const of = pts.filter(e => e.k === k)
    const detail = k === 'switch'
      ? of.filter(e => e.pt).map(e => describeSwitched(e.pt!, plan.elec!.points).join(', ')).join(' · ')
      : of.map(e => e.note).filter(Boolean).join(' · ')
    return { k, n: of.length, detail }
  }).filter(g => g.n)
})
const elecCounts = computed(() => {
  const n: Partial<Record<PlanElecKind, number>> = {}
  for (const e of plan.elec?.points ?? []) n[e.k] = (n[e.k] ?? 0) + 1
  return n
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
        <USwitch v-model="showLabels" label="Room names" />
        <USwitch v-model="showMep" label="Electrical & fire points" />
        <USwitch v-model="showElec" label="Lights, fans & sockets" />
        <USwitch v-model="showComm" label="Phone, TV & internet" />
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
          :show-labels="showLabels"
          :show-mep="showMep"
          :show-comm="showComm"
          :show-elec="showElec"
          :show-furniture="showFurniture"
          :show-context="showContext"
          :units="units"
          @select="selected = $event"
        />
      </div>

      <aside
        v-if="room || showMep || showComm || showElec"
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
          <div v-if="roomElec.length" class="mt-4">
            <h3 class="text-sm font-semibold text-highlighted mb-2">Lights, fans &amp; sockets</h3>
            <ul class="space-y-1.5 text-sm">
              <li v-for="g in roomElec" :key="g.k" class="flex items-start gap-2">
                <ElecIcon :kind="g.k" :size="18" class="mt-px" />
                <span>
                  <span class="tabular-num">{{ g.n }} ×</span> {{ ELEC_KINDS[g.k].label.toLowerCase() }}
                  <span v-if="g.detail" class="block text-xs text-muted">{{ g.k === 'switch' ? 'For ' : '' }}{{ g.detail }}</span>
                </span>
              </li>
            </ul>
          </div>
          <div v-if="roomComm.length" class="mt-4">
            <h3 class="text-sm font-semibold text-highlighted mb-2">Phone, TV &amp; internet</h3>
            <ul class="space-y-1.5 text-sm">
              <li v-for="(g, i) in roomComm" :key="i" class="flex items-start gap-2">
                <span class="flex gap-0.5 shrink-0 mt-0.5">
                  <span
                    v-for="k in g.kinds"
                    :key="k"
                    class="inline-flex items-center justify-center rounded-full text-[9px] font-bold text-white size-5"
                    :style="{ background: COMM_KINDS[k].color }"
                  >{{ COMM_KINDS[k].badge }}</span>
                </span>
                <span>{{ g.kinds.map(k => COMM_KINDS[k].label.replace(' outlet', '')).join(' + ') }} <span class="text-muted">· {{ g.wall }} wall</span></span>
              </li>
            </ul>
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

        <UCard v-if="showElec && plan.elec" class="pointer-events-auto shadow-lg ring ring-default bg-default/95 backdrop-blur">
          <h3 class="text-sm font-semibold text-highlighted mb-2">Lights, fans &amp; sockets</h3>
          <ul class="grid grid-cols-2 gap-x-3 gap-y-1 text-xs sm:text-sm sm:grid-cols-1 sm:gap-y-2">
            <li v-for="k in ELEC_ORDER" :key="k" class="flex items-start gap-1.5 sm:gap-2">
              <ElecIcon :kind="k" :size="16" class="sm:hidden" />
              <ElecIcon :kind="k" class="hidden sm:block mt-px" />
              <span>
                <span class="text-highlighted">{{ k === 'db' ? 'DB (MCBs)' : ELEC_KINDS[k].label }}</span> <span class="text-muted tabular-num whitespace-nowrap">× {{ elecCounts[k] ?? 0 }}</span>
                <span class="hidden sm:block text-xs text-muted">{{ ELEC_KINDS[k].hint }}</span>
              </span>
            </li>
          </ul>
          <p class="mt-2 text-xs text-muted">
            <span class="sm:hidden">Tap a symbol to see what it is.</span>
            <span class="hidden sm:inline">Hover a symbol to see what it is. Zoom in to see each point's number: a switchboard's numbers are the lights and fans (F1–F8) it switches.</span>
          </p>
        </UCard>

        <UCard v-if="showComm && plan.comm" class="pointer-events-auto shadow-lg ring ring-default bg-default/95 backdrop-blur">
          <h3 class="text-sm font-semibold text-highlighted mb-2">Phone, TV &amp; internet</h3>
          <ul class="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm sm:grid-cols-1 sm:gap-y-2">
            <li v-for="(k, key) in COMM_KINDS" :key="key" class="flex items-start gap-2">
              <span class="inline-flex items-center justify-center rounded-full text-[9px] font-bold text-white size-6 shrink-0" :style="{ background: k.color }">{{ k.badge }}</span>
              <span>
                <span class="text-highlighted"><span class="sm:hidden">{{ k.label.replace(' outlet', '') }}</span><span class="hidden sm:inline">{{ k.label }}</span></span> <span class="text-muted tabular-num whitespace-nowrap">× {{ commCounts[key] ?? 0 }}</span>
                <span class="hidden sm:block text-xs text-muted">{{ k.hint }}</span>
              </span>
            </li>
            <li class="flex items-start gap-2">
              <span class="inline-flex items-center justify-center rounded text-[10px] font-bold text-white size-6 shrink-0" :style="{ background: COMM_ROUTE_COLOR }">J</span>
              <span>
                <span class="text-highlighted">Junction box</span>
                <span class="hidden sm:block text-xs text-muted">The building's cable comes in here (dotted line) and is split to every room. Drawing room, west wall.</span>
              </span>
            </li>
            <li class="flex items-start gap-2">
              <span class="w-6 shrink-0 mt-2 border-t-2 border-dashed" :style="{ borderColor: COMM_ROUTE_COLOR }" />
              <span>
                <span class="text-highlighted">Conduit run</span>
                <span class="hidden sm:block text-xs text-muted">Pipes in the ceiling slab, dropping down the wall at each outlet. Don't drill along these lines.</span>
              </span>
            </li>
          </ul>
          <p class="mt-2 text-xs text-muted sm:hidden">
            Dashed lines are pipes in the ceiling slab: don't drill along them.
          </p>
          <p class="mt-2 text-xs text-muted hidden sm:block">
            From the as-built communication drawing. Routes are simplified; outlet positions are as drawn.
          </p>
        </UCard>
      </aside>
    </main>
  </div>
</template>
