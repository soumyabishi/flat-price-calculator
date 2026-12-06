<script setup lang="ts">
import planJson from '~/data/flat06-plan.json'
import type { PlanAcKind, PlanCommKind, PlanData, PlanElecKind, PlanFfKind, PlanFireKind, PlanWaterKind, SheetSnap } from '~/types/floor-plan'

useHead({
  title: 'FlatBuy — Flat 06 Floor Plan',
  meta: [
    { name: 'description', content: 'Interactive typical floor plan of Flat 06, Block F, Rajapushpa Imperia — dimensions, electrical, AC, phone and fire safety layers, room by room.' },
  ],
})

const plan = planJson as unknown as PlanData

const selected = ref<string | null>(null)
const showDims = ref(true)
const showLabels = ref(true)
const showComm = ref(false)
const showElec = ref(false)
const showFire = ref(false)
const showFf = ref(false)
const showAc = ref(false)
const showWater = ref(false)
const showFurniture = ref(false)
// furniture: your own layout where a room has one, the architect's everywhere else
const furnitureMine = ref(true)
const ownInteriors = chosenInteriors()
const interiors = computed(() => (showFurniture.value && furnitureMine.value ? ownInteriors : {}))
const showContext = ref(true)
const units = ref<'ftin' | 'mm'>('ftin')
const view = ref<{ zoomIn: () => void, zoomOut: () => void, fit: () => void, reveal: (id: string, bottomInset: number) => void } | null>(null)
const layersOpen = ref(false)
const sheet = ref<{ setSnap: (k: SheetSnap) => void, phone: boolean, heightOf: (k: SheetSnap) => number } | null>(null)
const snap = ref<SheetSnap>('peek')
const sheetOpen = computed(() => !!selected.value || servicesOn.value > 0)

// the layers panel starts open on wide screens, folded away on phones
onMounted(() => {
  layersOpen.value = window.matchMedia('(min-width: 640px)').matches
})

// building services, each shown with the first symbol of its legend
const services = [
  { id: 'elec', label: 'Lights, fans & sockets', on: showElec },
  { id: 'comm', label: 'Phone, TV & internet', on: showComm },
  { id: 'fire', label: 'Fire alarm & gas', on: showFire },
  { id: 'ff', label: 'Sprinklers', on: showFf },
  { id: 'ac', label: 'ACs & geysers', on: showAc },
  { id: 'water', label: 'Water & drainage', on: showWater },
] as const
// drawing options, styled like the service rows
const planOptions = [
  { label: 'Dimensions', on: showDims },
  { label: 'Room names', on: showLabels },
  { label: 'Furniture', on: showFurniture },
  { label: 'Corridor & neighbours', on: showContext },
] as const
const servicesOn = computed(() => services.filter(s => s.on.value).length)

// the room the card shows: follows the selection, but holds the last room while the sheet slides away,
// so it leaves with its content like an iOS sheet instead of collapsing on the way down
const cardId = ref<string | null>(selected.value)
const swap = ref('none') // room-to-room changes animate; opening from nothing doesn't
let clearCard: ReturnType<typeof setTimeout> | undefined
watch(selected, (id) => {
  clearTimeout(clearCard)
  if (id) {
    swap.value = cardId.value && cardId.value !== id ? 'room-swap' : 'none'
    cardId.value = id
    return
  }
  swap.value = 'none'
  if (servicesOn.value) cardId.value = null
  else clearCard = setTimeout(() => (cardId.value = null), 500)
}, { flush: 'sync' })
const room = computed(() => plan.rooms.find(r => r.id === cardId.value) ?? null)

// on phones the room card is a bottom sheet: tapping a room opens it half-way and moves the plan so the room stays in view
watch(selected, async (id) => {
  if (!sheet.value?.phone) return
  if (!id) {
    snap.value = 'peek'
    return
  }
  await nextTick()
  sheet.value.setSnap('half')
})
function onSettle(k: SheetSnap, h: number) {
  if (k === 'half' && selected.value) view.value?.reveal(selected.value, h)
}
const sheetTitle = computed(() => room.value?.name ?? 'Services')
const sheetSub = computed(() => room.value
  ? `${room.value.size} · ≈ ${area.value}`
  : `${servicesOn.value} layer${servicesOn.value === 1 ? '' : 's'} on · what each symbol means`)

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
const ELEC_ORDER: PlanElecKind[] = ['ceiling', 'wall', 'tube', 'mirror', 'foot', 'wardrobe', 'fan', 'exhaust', 'switch', 'socket', 'power', 'db', 'buzzer', 'bell']
const roomElec = computed(() => {
  if (!room.value || !plan.elec) return []
  const pts = plan.elec.points.filter(e => e.room === room.value!.id)
  return ELEC_ORDER.map((k) => {
    const of = pts.filter(e => e.k === k)
    const detail = k === 'switch'
      ? of.filter(e => e.pt).map(e => describeSwitched(e.pt!, plan.elec!.points).join(', ')).join(' · ')
      : [...new Set(of.map(e => e.note).filter(Boolean))].join(' · ')
    return { k, n: of.length, detail }
  }).filter(g => g.n)
})
// fire alarm & gas items in the selected room, one row per kind
const FIRE_ORDER: PlanFireKind[] = ['smoke', 'heat', 'gas', 'hob', 'meter', 'prs', 'valve', 'duct']
const roomFire = computed(() => {
  if (!room.value || !plan.fire) return []
  const pts = plan.fire.points.filter(f => f.room === room.value!.id)
  return FIRE_ORDER.map(k => ({ k, n: pts.filter(f => f.k === k).length, note: pts.find(f => f.k === k)?.note })).filter(g => g.n)
})
const fireCounts = computed(() => {
  const n: Partial<Record<PlanFireKind, number>> = {}
  for (const f of plan.fire?.points ?? []) n[f.k] = (n[f.k] ?? 0) + 1
  return n
})

// sprinklers in the selected room
const roomFf = computed(() => {
  if (!room.value || !plan.firefighting) return []
  const pts = plan.firefighting.points.filter(f => f.room === room.value!.id)
  const kinds = [...new Set(pts.map(f => f.k))]
  return kinds.map(k => ({ k, n: pts.filter(f => f.k === k).length, wall: pts.find(f => f.k === k)?.side }))
})
const FF_ORDER: PlanFfKind[] = ['sprinkler', 'ext-co2', 'ext-water']
const ffCounts = computed(() => {
  const n: Partial<Record<PlanFfKind, number>> = {}
  for (const f of plan.firefighting?.points ?? []) n[f.k] = (n[f.k] ?? 0) + 1
  return n
})

// ACs and geysers in the selected room
const AC_ORDER: PlanAcKind[] = ['ac', 'acsw', 'geyser', 'gsw', 'odu']
const roomAc = computed(() => {
  if (!room.value || !plan.ac) return []
  return plan.ac.points.filter(a => a.room === room.value!.id)
    .sort((a, b) => AC_ORDER.indexOf(a.k) - AC_ORDER.indexOf(b.k))
})
const acCounts = computed(() => {
  const n: Partial<Record<PlanAcKind, number>> = {}
  for (const a of plan.ac?.points ?? []) n[a.k] = (n[a.k] ?? 0) + 1
  return n
})

// plumbing fixtures in the selected room, one row per kind
const WATER_ORDER: PlanWaterKind[] = ['ewc', 'hf', 'wb', 'sh', 'ft', 'ks', 'aqp', 'wm', 'dw', 'meter', 'shaft']
const roomWater = computed(() => {
  if (!room.value || !plan.water) return []
  const pts = plan.water.points.filter(w => w.room === room.value!.id)
  return WATER_ORDER.map(k => ({ k, n: pts.filter(w => w.k === k).length, note: pts.find(w => w.k === k)?.note })).filter(g => g.n)
})
const waterCounts = computed(() => {
  const n: Partial<Record<PlanWaterKind, number>> = {}
  for (const w of plan.water?.points ?? []) n[w.k] = (n[w.k] ?? 0) + 1
  return n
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
    <header class="shrink-0 border-b border-default px-2 sm:px-4 py-2 flex items-center gap-3">
      <div class="flex items-center gap-1 sm:gap-2 min-w-0 flex-1">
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
      <!-- mobile: the controls sit in the header; wide screens use the floating toolbar instead -->
      <div class="flex items-center sm:hidden">
        <UButton
          icon="i-ph-stack"
          :color="layersOpen ? 'primary' : 'neutral'"
          :variant="layersOpen ? 'soft' : 'outline'"
          size="sm"
          :aria-expanded="layersOpen"
          aria-controls="plan-layers"
          aria-label="Layers"
          @click="layersOpen = !layersOpen"
        >
          <UBadge v-if="servicesOn" :label="String(servicesOn)" size="sm" class="tabular-num rounded-full" :aria-label="`${servicesOn} services on`" />
        </UButton>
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
          :show-comm="showComm"
          :show-elec="showElec"
          :show-fire="showFire"
          :show-ff="showFf"
          :show-ac="showAc"
          :show-water="showWater"
          :show-furniture="showFurniture"
          :interiors="interiors"
          :show-context="showContext"
          :units="units"
          @select="selected = $event"
        />
      </div>

      <!-- north arrow: top-left on phones, bottom-left on wide screens -->
      <PlanCompass class="absolute z-[5] pointer-events-none select-none left-2 top-2 sm:top-auto sm:left-3 sm:bottom-3" :size="64" />

      <!-- floating toolbar (wide screens only): top-right on phones is the header, so this sits bottom-right -->
      <div class="absolute z-30 hidden sm:flex flex-col items-center gap-1.5 right-3 bottom-3">
        <UButton
          icon="i-ph-stack"
          :color="layersOpen ? 'primary' : 'neutral'"
          :variant="layersOpen ? 'soft' : 'outline'"
          size="md"
          class="rounded-xl shadow-lg ring ring-default plan-panel backdrop-blur"
          :aria-expanded="layersOpen"
          aria-controls="plan-layers"
          aria-label="Layers"
          @click="layersOpen = !layersOpen"
        >
          <UBadge v-if="servicesOn" :label="String(servicesOn)" size="sm" class="tabular-num rounded-full" :aria-label="`${servicesOn} services on`" />
        </UButton>
        <div class="flex sm:flex-col items-center rounded-xl shadow-lg ring ring-default plan-panel backdrop-blur overflow-hidden">
          <UButton icon="i-ph-plus" color="neutral" variant="ghost" size="md" class="rounded-none" aria-label="Zoom in" @click="view?.zoomIn()" />
          <div class="h-px w-8 sm:w-auto sm:h-px bg-inverted/20 dark:bg-white/10" />
          <UButton icon="i-ph-minus" color="neutral" variant="ghost" size="md" class="rounded-none" aria-label="Zoom out" @click="view?.zoomOut()" />
          <div class="h-px w-8 sm:w-auto sm:h-px bg-inverted/20 dark:bg-white/10" />
          <UButton icon="i-ph-arrows-in" color="neutral" variant="ghost" size="md" class="rounded-none" aria-label="Fit plan" @click="view?.fit()" />
          <div class="h-px w-8 sm:w-auto sm:h-px bg-inverted/20 dark:bg-white/10" />
          <ColorModeButton class="rounded-none" />
        </div>
      </div>

      <!-- layers panel, floating over the top-left of the plan -->
      <section
        v-show="layersOpen"
        id="plan-layers"
        aria-label="Layers"
        class="absolute z-20 inset-x-2 top-2 sm:inset-x-auto sm:left-3 sm:top-3 sm:w-64 max-h-[calc(100%-1rem)] overflow-y-auto
               rounded-lg shadow-lg ring ring-default plan-panel backdrop-blur p-3 select-none"
      >
        <div class="flex items-center justify-between">
          <h2 class="text-xs font-semibold uppercase tracking-wide text-muted">
            Services
          </h2>
          <UButton icon="i-ph-x" color="neutral" variant="ghost" size="xs" aria-label="Close layers" @click="layersOpen = false" />
        </div>
        <ul class="mt-1">
          <li v-for="s in services" :key="s.id">
            <label class="flex items-center gap-2.5 rounded-md px-1.5 py-1.5 -mx-1.5 cursor-pointer hover:bg-elevated">
              <ElecIcon v-if="s.id === 'elec'" kind="ceiling" :size="20" />
              <CommIcon v-else-if="s.id === 'comm'" kind="lan" :size="20" />
              <FireIcon v-else-if="s.id === 'fire'" kind="smoke" :size="20" />
              <FireIcon v-else-if="s.id === 'ff'" kind="sprinkler" :size="20" />
              <AcIcon v-else-if="s.id === 'ac'" kind="ac" :size="20" />
              <WaterIcon v-else kind="sh" :size="20" />
              <span class="flex-1 text-sm" :class="s.on.value ? 'text-highlighted font-medium' : 'text-default'">{{ s.label }}</span>
              <USwitch v-model="s.on.value" size="sm" />
            </label>
          </li>
        </ul>

        <h2 class="mt-3 pt-3 border-t border-default text-xs font-semibold uppercase tracking-wide text-muted">
          Plan
        </h2>
        <ul class="mt-1">
          <li v-for="o in planOptions" :key="o.label">
            <label class="flex items-center gap-2.5 rounded-md px-1.5 py-1.5 -mx-1.5 cursor-pointer hover:bg-elevated">
              <span class="flex-1 text-sm" :class="o.on.value ? 'text-highlighted font-medium' : 'text-default'">{{ o.label }}</span>
              <!-- units only matter while dimensions are shown -->
              <span v-if="o.label === 'Dimensions' && showDims" class="inline-flex rounded-md border border-default p-0.5" role="group" aria-label="Dimension units">
                <UButton size="xs" :color="units === 'ftin' ? 'primary' : 'neutral'" :variant="units === 'ftin' ? 'solid' : 'ghost'" :aria-pressed="units === 'ftin'" @click="units = 'ftin'">
                  ft-in
                </UButton>
                <UButton size="xs" :color="units === 'mm' ? 'primary' : 'neutral'" :variant="units === 'mm' ? 'solid' : 'ghost'" :aria-pressed="units === 'mm'" @click="units = 'mm'">
                  mm
                </UButton>
              </span>
              <span v-if="o.label === 'Furniture' && showFurniture" class="inline-flex rounded-md border border-default p-0.5" role="group" aria-label="Whose furniture">
                <UButton size="xs" :color="furnitureMine ? 'primary' : 'neutral'" :variant="furnitureMine ? 'solid' : 'ghost'" :aria-pressed="furnitureMine" @click="furnitureMine = true">
                  Mine
                </UButton>
                <UButton size="xs" :color="!furnitureMine ? 'primary' : 'neutral'" :variant="!furnitureMine ? 'solid' : 'ghost'" :aria-pressed="!furnitureMine" @click="furnitureMine = false">
                  Architect
                </UButton>
              </span>
              <USwitch v-model="o.on.value" size="sm" />
            </label>
          </li>
        </ul>
      </section>

      <PlanSheet
        ref="sheet"
        v-model:snap="snap"
        :title="sheetTitle"
        :subtitle="sheetSub"
        :open="sheetOpen"
        panel-class="sm:right-3 sm:top-3 sm:bottom-auto sm:w-80 sm:max-h-[calc(100%-1.5rem)]"
        @settle="onSettle"
      >
        <template #actions>
          <UButton v-if="room" icon="i-ph-x" color="neutral" variant="ghost" size="xs" aria-label="Clear selection" @click="selected = null" />
        </template>
        <Transition :name="swap" mode="out-in">
          <section v-if="room" :key="room.id" class="p-3">
          <div class="hidden sm:flex items-start justify-between gap-2">
            <h2 class="text-lg font-bold text-highlighted leading-tight">
              {{ room.name }}
            </h2>
            <UButton icon="i-ph-x" color="neutral" variant="ghost" size="xs" aria-label="Clear selection" @click="selected = null" />
          </div>
          <dl class="sm:mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt class="text-muted">Size</dt>
            <dd class="tabular-num">{{ room.size }}</dd>
            <dt class="text-muted">Clear</dt>
            <dd class="tabular-num">{{ mm }}</dd>
            <dt class="text-muted">Area</dt>
            <dd class="tabular-num">≈ {{ area }}</dd>
          </dl>
          <div v-if="ownInteriors[room.id]" class="mt-3 rounded-md bg-elevated p-2.5">
            <p class="text-xs text-muted">
              Your interior plan · {{ ownInteriors[room.id]!.name }}
            </p>
            <p class="text-sm text-highlighted">
              {{ ownInteriors[room.id]!.title }}
            </p>
            <UButton :to="`/floor-plan/${room.id}`" size="sm" class="mt-2" trailing-icon="i-ph-arrow-right">
              Open room plan
            </UButton>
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
                <span class="flex gap-0.5 shrink-0">
                  <CommIcon v-for="k in g.kinds" :key="k" :kind="k" :size="20" />
                </span>
                <span>{{ g.kinds.map(k => COMM_KINDS[k].label.replace(' outlet', '')).join(' + ') }} <span class="text-muted">· {{ g.wall }} wall</span></span>
              </li>
            </ul>
          </div>
          <div v-if="roomFire.length" class="mt-4">
            <h3 class="text-sm font-semibold text-highlighted mb-2">Fire alarm &amp; gas</h3>
            <ul class="space-y-1.5 text-sm">
              <li v-for="g in roomFire" :key="g.k" class="flex items-start gap-2">
                <FireIcon :kind="g.k" :size="18" class="mt-px" />
                <span>
                  <span v-if="g.n > 1" class="tabular-num">{{ g.n }} × </span>{{ g.n > 1 ? FIRE_KINDS[g.k].label.toLowerCase() + 's' : FIRE_KINDS[g.k].label }}
                  <span v-if="g.note" class="block text-xs text-muted">{{ g.note }}</span>
                </span>
              </li>
            </ul>
          </div>
          <div v-if="roomFf.length" class="mt-4">
            <h3 class="text-sm font-semibold text-highlighted mb-2">Fire fighting</h3>
            <ul class="space-y-1.5 text-sm">
              <li v-for="g in roomFf" :key="g.k" class="flex items-start gap-2">
                <FireIcon :kind="g.k" :size="18" class="mt-px" />
                <span>{{ g.n > 1 ? `${g.n} × ` : '' }}{{ FF_KINDS[g.k].label.toLowerCase() }}<span v-if="g.wall" class="text-muted"> · {{ WALL_NAME[g.wall] }} wall</span></span>
              </li>
            </ul>
          </div>
          <div v-if="roomAc.length" class="mt-4">
            <h3 class="text-sm font-semibold text-highlighted mb-2">ACs &amp; geysers</h3>
            <ul class="space-y-1.5 text-sm">
              <li v-for="a in roomAc" :key="a.k + a.pt" class="flex items-start gap-2">
                <AcIcon :kind="a.k" :size="18" class="mt-px" />
                <span>{{ AC_KINDS[a.k].label }} {{ a.pt }}<span v-if="a.side" class="text-muted"> · {{ WALL_NAME[a.side] }} wall</span></span>
              </li>
            </ul>
          </div>
          <div v-if="roomWater.length" class="mt-4">
            <h3 class="text-sm font-semibold text-highlighted mb-2">Water &amp; drainage</h3>
            <ul class="space-y-1.5 text-sm">
              <li v-for="g in roomWater" :key="g.k" class="flex items-start gap-2">
                <WaterIcon :kind="g.k" :size="18" class="mt-px" />
                <span>
                  <span v-if="g.n > 1" class="tabular-num">{{ g.n }} × </span>{{ g.n > 1 ? WATER_KINDS[g.k].label.toLowerCase() + 's' : WATER_KINDS[g.k].label }}
                  <span v-if="g.note" class="block text-xs text-muted">{{ g.note }}</span>
                </span>
              </li>
            </ul>
          </div>
          <p class="mt-4 text-xs text-muted">
            Furniture layouts for this room will open here.
          </p>
        </section>
        </Transition>

        <section v-if="showElec && plan.elec" class="p-3">
          <h3 class="text-sm font-semibold text-highlighted mb-2">Lights, fans &amp; sockets</h3>
          <ul class="grid grid-cols-2 gap-x-3 gap-y-1 text-xs sm:text-sm sm:grid-cols-1 sm:gap-y-2">
            <li v-for="k in ELEC_ORDER" :key="k" class="flex items-start gap-1.5 sm:gap-2">
              <ElecIcon :kind="k" :size="16" class="sm:hidden" />
              <ElecIcon :kind="k" class="hidden sm:block mt-px" />
              <span>
                <span class="text-highlighted">{{ k === 'db' ? 'MCB board (DB)' : ELEC_KINDS[k].label }}</span> <span class="text-muted tabular-num whitespace-nowrap">× {{ elecCounts[k] ?? 0 }}</span>
                <span class="hidden sm:block text-xs text-muted">{{ ELEC_KINDS[k].hint }}</span>
              </span>
            </li>
          </ul>
          <p class="mt-2 text-xs text-muted">
            <span class="sm:hidden">Tap a symbol to see what it is.</span>
            <span class="hidden sm:inline">Hover a symbol to see what it is. Zoom in to see each point's number: a switchboard's numbers are the lights and fans (F1–F8) it switches.</span>
          </p>
        </section>

        <section v-if="showFire && plan.fire" class="p-3">
          <h3 class="text-sm font-semibold text-highlighted mb-2">Fire alarm &amp; gas</h3>
          <ul class="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm sm:grid-cols-1 sm:gap-y-2">
            <li v-for="k in FIRE_ORDER" :key="k" class="flex items-start gap-2">
              <FireIcon :kind="k" :size="24" />
              <span>
                <span class="text-highlighted">{{ FIRE_KINDS[k].label }}</span> <span v-if="(fireCounts[k] ?? 0) > 1" class="text-muted tabular-num whitespace-nowrap">× {{ fireCounts[k] }}</span>
                <span class="hidden sm:block text-xs text-muted">{{ FIRE_KINDS[k].hint }}</span>
              </span>
            </li>
            <li class="flex items-start gap-2">
              <span class="w-6 shrink-0 mt-2 border-t-[3px] border-dotted" :style="{ borderColor: FIRE_CABLE_COLOR }" />
              <span>
                <span class="text-highlighted">Alarm cable</span>
                <span class="hidden sm:block text-xs text-muted">Runs in the ceiling from the corridor to each detector.</span>
              </span>
            </li>
            <li class="flex items-start gap-2">
              <span class="w-6 h-1.5 shrink-0 mt-1.5 rounded-full" :style="{ background: GAS_PIPE_COLOR }" />
              <span>
                <span class="text-highlighted">Gas pipe</span>
                <span class="hidden sm:block text-xs text-muted">From the duct in the utility, along the wall to the hob. Don't drill along it.</span>
              </span>
            </li>
          </ul>
          <p class="mt-2 text-xs text-muted">
            From the fire alarm &amp; LPG layout. Hooters, call points and the talk-back unit are in the common corridor, not in the flat.
          </p>
        </section>

        <section v-if="showFf && plan.firefighting" class="p-3">
          <h3 class="text-sm font-semibold text-highlighted mb-2">Sprinklers &amp; extinguishers</h3>
          <ul class="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm sm:grid-cols-1 sm:gap-y-2">
            <li v-for="k in FF_ORDER" :key="k" class="flex items-start gap-2">
              <FireIcon :kind="k" :size="24" />
              <span>
                <span class="text-highlighted">{{ FF_KINDS[k].label }}</span> <span v-if="(ffCounts[k] ?? 0) > 1" class="text-muted tabular-num whitespace-nowrap">× {{ ffCounts[k] }}</span>
                <span class="hidden sm:block text-xs text-muted">{{ FF_KINDS[k].hint }}</span>
              </span>
            </li>
            <li class="flex items-start gap-2">
              <span class="w-6 h-1.5 shrink-0 mt-1.5 rounded-full" :style="{ background: FF_PIPE_COLOR }" />
              <span>
                <span class="text-highlighted">Sprinkler pipe</span>
                <span class="hidden sm:block text-xs text-muted">Water main in the ceiling, 40 mm from the corridor down to 25 mm. Don't drill along it.</span>
              </span>
            </li>
          </ul>
          <p class="mt-2 text-xs text-muted">
            From the fire fighting layout. Each bedroom, the drawing, dining and living rooms and the kitchen have one wall sprinkler.
          </p>
        </section>

        <section v-if="showAc && plan.ac" class="p-3">
          <h3 class="text-sm font-semibold text-highlighted mb-2">ACs &amp; geysers</h3>
          <ul class="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm sm:grid-cols-1 sm:gap-y-2">
            <li v-for="k in AC_ORDER" :key="k" class="flex items-start gap-2">
              <AcIcon :kind="k" :size="24" />
              <span>
                <span class="text-highlighted">{{ AC_KINDS[k].label }}</span> <span v-if="k !== 'odu'" class="text-muted tabular-num whitespace-nowrap">× {{ acCounts[k] ?? 0 }}</span>
                <span class="hidden sm:block text-xs text-muted">{{ AC_KINDS[k].hint }}</span>
              </span>
            </li>
            <li class="flex items-start gap-2">
              <span class="w-6 shrink-0 mt-2 border-t-2 border-dashed" :style="{ borderColor: AC_CONDUIT_COLOR }" />
              <span>
                <span class="text-highlighted">Power conduit</span>
                <span class="hidden sm:block text-xs text-muted">25 mm conduit in the ceiling from the DB by the main door. Don't drill along it.</span>
              </span>
            </li>
          </ul>
          <p class="mt-2 text-xs text-muted">
            <span class="sm:hidden">Tap an AC or geyser to see its switch.</span>
            <span class="hidden sm:inline">Hover an AC or geyser to see its switch, and the reverse.</span>
            From the Power &amp; AC layout. AC switches are where their conduit ends (AC2, AC3 and AC6 by their labels, as they share a geyser's conduit). The drawing doesn't show where the indoor units go, so they're drawn beside their switch.
          </p>
        </section>

        <section v-if="showWater && plan.water" class="p-3">
          <h3 class="text-sm font-semibold text-highlighted mb-2">Water &amp; drainage</h3>
          <ul class="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm sm:grid-cols-1 sm:gap-y-2">
            <li v-for="k in WATER_ORDER" :key="k" class="flex items-start gap-2">
              <WaterIcon :kind="k" :size="24" />
              <span>
                <span class="text-highlighted">{{ WATER_KINDS[k].label }}</span> <span v-if="(waterCounts[k] ?? 0) > 1" class="text-muted tabular-num whitespace-nowrap">× {{ waterCounts[k] }}</span>
                <span class="hidden sm:block text-xs text-muted">{{ WATER_KINDS[k].hint }}</span>
              </span>
            </li>
          </ul>
          <p class="mt-2 text-xs text-muted">
            From the as-built water supply &amp; drainage drawing. Hot and cold pipes run inside the wet walls and above the false ceiling, so don't drill near these fixtures.
          </p>
        </section>

        <section v-if="showComm && plan.comm" class="p-3">
          <h3 class="text-sm font-semibold text-highlighted mb-2">Phone, TV &amp; internet</h3>
          <!-- the junction box first: it's where everything starts -->
          <div class="mb-2.5 flex items-start gap-2.5 rounded-lg p-2" :style="{ background: COMM_ROUTE_COLOR + '1f', boxShadow: `inset 0 0 0 1px ${COMM_ROUTE_COLOR}80` }">
            <CommIcon kind="junction" :size="30" />
            <span class="text-sm">
              <span class="font-semibold text-highlighted">Junction box</span>
              <span class="block text-xs text-muted">Main box: the building's cable comes in here (dotted line) and is split to every room. Drawing room, west wall.</span>
            </span>
          </div>
          <ul class="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm sm:grid-cols-1 sm:gap-y-2">
            <li v-for="(k, key) in COMM_KINDS" :key="key" class="flex items-start gap-2">
              <CommIcon :kind="key" :size="24" />
              <span>
                <span class="text-highlighted"><span class="sm:hidden">{{ k.label.replace(' outlet', '') }}</span><span class="hidden sm:inline">{{ k.label }}</span></span> <span class="text-muted tabular-num whitespace-nowrap">× {{ commCounts[key] ?? 0 }}</span>
                <span class="hidden sm:block text-xs text-muted">{{ k.hint }}</span>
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
        </section>
      </PlanSheet>
    </main>
  </div>
</template>
