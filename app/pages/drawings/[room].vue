<script setup lang="ts">
// Carpenter drawings for a room's pieces, each drawn live from its data: a piece (wardrobe, TV console, …)
// on a pan-and-zoom canvas, one view at a time, with dimensions, the doors on or off, a tape measure,
// and parts you can hover or select (they light up in every view and in the cut list). Side panel (bottom
// sheet on phones) holds the sizes, cut list and hardware. Print lays the piece's views out flat.
import planJson from '~/data/flat06-plan.json'
import type { PlanData, SheetSnap } from '~/types/floor-plan'
import type { DrawingUnits } from '~/types/drawing'

const plan = planJson as unknown as PlanData
const route = useRoute()
const router = useRouter()
const roomId = computed(() => String(route.params.room))
const room = computed(() => plan.rooms.find(r => r.id === roomId.value) ?? null)
const unitIds = computed(() => unitsFor(roomId.value))
// the active piece: from the piece tabs or a ?piece= link; a single-piece room needs no tabs
const pieceId = computed(() => {
  const q = String(route.query.piece ?? '')
  if (q && unitIds.value.includes(q)) return q
  return unitIds.value[0] ?? roomId.value
})
const d = computed(() => DRAWINGS[pieceId.value] ?? null)
const views = computed(() => d.value?.model.views ?? [])
function setPiece(id: string) {
  router.replace({ query: { ...route.query, piece: unitIds.value.length > 1 ? id : undefined } })
}
const piecesOpen = ref(true) // the Services-style panel, on wide screens
onMounted(() => {
  piecesOpen.value = window.matchMedia('(min-width: 640px)').matches
})
// phones: the view toolbar sits under the pieces cluster, so track its height
const piecesWrap = ref<HTMLElement | null>(null)
const piecesH = ref(0)
let piecesRo: ResizeObserver | null = null
onMounted(() => {
  piecesRo = new ResizeObserver((es) => {
    for (const e of es) {
      const box = Array.isArray(e.borderBoxSize) ? e.borderBoxSize[0]?.blockSize : (e.target as HTMLElement).offsetHeight
      piecesH.value = Number(box) || 0
    }
  })
  if (piecesWrap.value) piecesRo.observe(piecesWrap.value)
})
onBeforeUnmount(() => piecesRo?.disconnect())
function pieceIcon(id: string) {
  if (id.includes('console') || id.includes('tv')) return 'i-ph-television'
  if (id.includes('wardrobe') || id.includes('storage')) return 'i-ph-coat-hanger'
  return 'i-ph-cube'
}

// the active view: from the tabs, the arrow keys or a #front / #plan … link
const active = ref('front')
watch(d, () => (active.value = views.value[0]?.id ?? 'front'))
const activeView = computed(() => views.value.find(v => v.id === active.value) ?? views.value[0] ?? null)
function setView(id: string) {
  if (views.value.some(v => v.id === id)) active.value = id
}
function fromHash(h: string | undefined) {
  const id = (h ?? '').replace(/^#/, '')
  if (id) setView(id)
}
watch(() => route.hash, fromHash)
onMounted(() => fromHash(route.hash))

const open = ref(false) // doors and shutters off
const showDims = ref(true)
const units = ref<DrawingUnits>('both')
const measure = ref(false)
const selected = ref<string | null>(null)

function onKey(e: KeyboardEvent) {
  if (!d.value || (e.target as HTMLElement)?.closest?.('input, textarea')) return
  const i = views.value.findIndex(v => v.id === active.value)
  if (e.key === 'ArrowRight') setView(views.value[Math.min(views.value.length - 1, i + 1)]!.id)
  else if (e.key === 'ArrowLeft') setView(views.value[Math.max(0, i - 1)]!.id)
  else if (e.key === 'm' || e.key === 'M') measure.value = !measure.value
  else if (e.key === 'd' || e.key === 'D') open.value = !open.value
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

const printSheets = () => window.print()

useHead(() => ({
  title: `FlatBuy — ${d.value?.title ?? 'Carpenter drawings'}`,
  meta: [{ name: 'description', content: `Carpenter drawings for ${room.value?.name ?? 'a room'}: elevations, plan, section and details with every dimension.` }],
}))

const view = ref<{ zoomIn: () => void, zoomOut: () => void, fit: () => void, clearMeasure: () => void } | null>(null)

// parts ↔ cut list
const partById = computed(() => new Map((d.value?.model.parts ?? []).map(p => [p.id, p])))
const cutById = computed(() => new Map((d.value?.cutList ?? []).map(r => [r.id, r])))
const partByCut = computed(() => new Map((d.value?.model.parts ?? []).filter(p => p.cut).map(p => [p.cut!, p])))
const sel = computed(() => (selected.value ? partById.value.get(selected.value) ?? null : null))
const selCut = computed(() => (sel.value?.cut ? cutById.value.get(sel.value.cut) ?? null : null))
const selViews = computed(() => views.value.filter(v => sel.value?.views[v.id]))
function tip(id: string) {
  const p = partById.value.get(id)
  if (!p) return null
  const c = p.cut ? cutById.value.get(p.cut) : null
  return { title: p.name, sub: c ? `${c.size} mm · × ${c.qty}` : p.note?.split('.')[0] }
}
function selectPart(id: string | null) {
  selected.value = id
  if (id) {
    snap.value = snap.value === 'peek' ? 'half' : snap.value
    nextTick(() => document.getElementById('selected-part')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }
}
// picking a cut-list row selects its part, and jumps to a view that shows it (opening the doors if it's inside)
function pickCut(cutId: string) {
  const p = partByCut.value.get(cutId)
  if (!p) return
  if (selected.value === p.id) {
    selected.value = null
    return
  }
  selected.value = p.id
  if (!p.views[active.value]) {
    const v = views.value.find(x => p.views[x.id])
    if (v) active.value = v.id
  }
  if (active.value === 'front') {
    if (p.group === 'fronts') open.value = false
    else if (p.group === 'inside') open.value = true
  }
}

// details panel: a side panel on wide screens, an iOS-style bottom sheet on phones (PlanSheet)
const panelOpen = ref(true)
const snap = ref<SheetSnap>('peek')
const PEEK = 76
function onSettle(k: SheetSnap) {
  if (k === 'peek') view.value?.fit()
}

const summaryLine = computed(() => {
  if (!d.value) return ''
  return `${views.value.length} views · ${d.value.cutList.length} parts to cut`
})
const totalParts = computed(() => {
  if (!d.value) return 0
  return d.value.cutList.reduce((n, r) => n + Number(/\d+/.exec(r.qty)?.[0] ?? 0), 0)
})
// keep the fitted drawing clear of the toolbar on top and the caption / zoom buttons below
const wide = ref(true)
onMounted(() => {
  const mq = window.matchMedia('(min-width: 640px)')
  wide.value = mq.matches
  mq.addEventListener('change', e => (wide.value = e.matches))
})
const insets = computed(() => (wide.value ? { top: 60, right: 60, bottom: 76, left: 8 } : { top: 140, right: 8, bottom: 52, left: 8 }))
const unitOptions: { id: DrawingUnits, label: string }[] = [
  { id: 'both', label: 'ft-in + mm' },
  { id: 'ftin', label: 'ft-in' },
  { id: 'mm', label: 'mm' },
]
const printViews = computed(() => views.value.flatMap(v => v.hasFronts
  ? [{ key: `${v.id}-closed`, id: v.id, open: false, title: `${v.title} — doors on`, caption: v.caption }, { key: `${v.id}-open`, id: v.id, open: true, title: `${v.title} — doors off`, caption: v.caption }]
  : [{ key: v.id, id: v.id, open: false, title: v.title, caption: v.caption }]))
</script>

<template>
  <div class="h-dvh flex flex-col overflow-hidden bg-default text-default print:h-auto print:overflow-visible">
    <header class="shrink-0 border-b border-default px-2 sm:px-4 py-2 flex items-center gap-3 print:hidden">
      <UButton :to="`/floor-plan/${roomId}`" variant="ghost" color="neutral" size="sm" icon="i-ph-arrow-left" :aria-label="`Back to ${room?.name ?? 'the room'}`" />
      <div class="min-w-0 flex-1">
        <p class="text-xs font-semibold uppercase tracking-wide text-muted">
          {{ room?.name ?? 'Room' }} · Flat 06
        </p>
        <h1 class="text-base sm:text-lg font-bold text-highlighted leading-tight truncate">
          {{ d?.title ?? 'No drawings yet' }}
        </h1>
      </div>
      <UButton icon="i-ph-printer" color="neutral" variant="outline" size="sm" @click="printSheets">
        <span class="hidden sm:inline">Print</span>
      </UButton>
      <ColorModeButton />
    </header>

    <main v-if="d" class="relative flex-1 min-h-0 overflow-hidden print:hidden">
      <div
        class="absolute inset-x-0 top-0 bottom-[76px] sm:bottom-0 sm:transition-[right] sm:duration-500 sm:ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
        :class="panelOpen ? 'sm:right-[22rem]' : 'sm:right-0'"
      >
        <UnitDrawing
          ref="view"
          :model="d.model"
          :view="active"
          :open="open"
          :show-dims="showDims"
          :units="units"
          :selected="selected"
          :measure="measure"
          :tip="tip"
          :insets="insets"
          @select="selectPart"
        />

                <!-- pieces: the Services-style panel; in flow on phones, pinned top-left on wide screens -->
        <div ref="piecesWrap" class="absolute z-10 left-3 top-3 flex flex-wrap items-start gap-2 pointer-events-none">
          <template v-if="unitIds.length > 1">
            <section
              v-show="piecesOpen"
              id="drawing-pieces"
              aria-label="Pieces"
              class="pointer-events-auto w-52 rounded-lg shadow-lg ring ring-default plan-panel backdrop-blur p-2.5 select-none"
            >
              <div class="flex items-center justify-between">
                <h2 class="text-xs font-semibold uppercase tracking-wide text-muted">
                  Pieces
                </h2>
                <UButton icon="i-ph-x" color="neutral" variant="ghost" size="xs" aria-label="Hide pieces" @click="piecesOpen = false" />
              </div>
              <URadioGroup
                :model-value="pieceId"
                :items="unitIds"
                size="sm"
                color="primary"
                class="mt-1 w-full"
                indicator="end"
                :ui="{
                  fieldset: '',
                  item: 'flex items-center gap-2.5 px-1.5 py-1.5 -mx-1.5 rounded-md cursor-pointer hover:bg-elevated',
                  label: 'w-full',
                  container: 'shrink-0 ms-auto',
                }"
                @update:model-value="setPiece($event as string)"
              >
                <template #label="{ item }">
                  <span
                    class="flex w-full items-center gap-2.5 text-sm"
                    :class="item === pieceId || item?.value === pieceId ? 'text-highlighted font-medium' : 'text-default'"
                  >
                    <UIcon :name="pieceIcon(String(item?.value ?? item))" :size="20" />
                    {{ DRAWINGS[String(item?.value ?? item)]?.unit }}
                  </span>
                </template>
              </URadioGroup>
            </section>
            <UButton
              v-show="!piecesOpen"
              class="pointer-events-auto"
              icon="i-ph-stack"
              color="primary"
              variant="soft"
              size="sm"
              aria-controls="drawing-pieces"
              aria-expanded="false"
              aria-label="Pieces"
              @click="piecesOpen = true"
            >
              {{ DRAWINGS[pieceId]?.unit }}
            </UButton>
          </template>
        </div>

        <!-- views + options: centred; on phones always below the pieces cluster, on wide screens right of the open panel -->
        <div
          class="absolute z-10 top-3 left-1/2 -translate-x-1/2 max-w-[calc(100%-1.5rem)] flex flex-wrap items-start justify-center gap-2 pointer-events-none motion-reduce:transition-none transition-all duration-300"
          :class="unitIds.length > 1 && piecesOpen ? 'sm:left-[15.5rem] sm:translate-x-0' : ''"
          :style="!wide ? { top: `calc(1.5rem + ${piecesH}px)`, left: '0.75rem', right: '0.75rem', transform: 'none' } : undefined"
        >
          <nav class="pointer-events-auto flex gap-1 rounded-xl shadow-lg ring ring-default plan-panel backdrop-blur p-1.5 max-w-full overflow-x-auto" aria-label="Views">
            <UButton
              v-for="v in views"
              :key="v.id"
              size="xs"
              :color="v.id === active ? 'primary' : 'neutral'"
              :variant="v.id === active ? 'solid' : 'ghost'"
              :aria-pressed="v.id === active"
              class="shrink-0"
              @click="setView(v.id)"
            >
              {{ v.short }}
            </UButton>
          </nav>
          <div class="pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl shadow-lg ring ring-default plan-panel backdrop-blur px-2.5 py-1.5">
            <label v-if="activeView?.hasFronts" class="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
              <USwitch :model-value="!open" size="xs" @update:model-value="open = !$event" />
              Doors
            </label>
            <label class="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
              <USwitch v-model="showDims" size="xs" />
              Sizes
            </label>
            <span v-if="showDims || measure" class="inline-flex rounded-md border border-default p-0.5" role="group" aria-label="Units">
              <UButton
                v-for="u in unitOptions"
                :key="u.id"
                size="xs"
                :color="units === u.id ? 'primary' : 'neutral'"
                :variant="units === u.id ? 'solid' : 'ghost'"
                :aria-pressed="units === u.id"
                @click="units = u.id"
              >
                {{ u.label }}
              </UButton>
            </span>
            <UButton
              size="xs"
              icon="i-ph-ruler"
              :color="measure ? 'primary' : 'neutral'"
              :variant="measure ? 'solid' : 'outline'"
              :aria-pressed="measure"
              @click="measure = !measure"
            >
              Measure
            </UButton>
          </div>
        </div>

        <!-- caption of the shown view, or how to measure -->
        <p class="absolute z-10 left-3 right-16 bottom-3 hidden sm:block max-w-xl text-xs leading-relaxed text-dimmed plan-panel rounded-lg backdrop-blur ring ring-default shadow-lg px-3 py-2">
          <template v-if="measure">
            <span class="font-semibold text-muted">Measuring.</span>
            Click two points — they snap to board edges — and the tape reads along the longer axis. Click again to start over, Esc to clear.
          </template>
          <template v-else>
            <span class="font-semibold text-muted">{{ activeView?.title }}.</span>
            {{ activeView?.caption }}
            <span class="text-muted">Hover or click a part to see its cut size.</span>
          </template>
        </p>

        <!-- zoom controls -->
        <div class="absolute z-20 hidden sm:flex flex-col items-center gap-1.5 right-3 bottom-3">
          <div class="flex flex-col items-center rounded-xl shadow-lg ring ring-default plan-panel backdrop-blur overflow-hidden">
            <UButton icon="i-ph-plus" color="neutral" variant="ghost" size="md" class="rounded-none" aria-label="Zoom in" @click="view?.zoomIn()" />
            <div class="h-px w-full bg-inverted/20 dark:bg-white/10" />
            <UButton icon="i-ph-minus" color="neutral" variant="ghost" size="md" class="rounded-none" aria-label="Zoom out" @click="view?.zoomOut()" />
            <div class="h-px w-full bg-inverted/20 dark:bg-white/10" />
            <UButton icon="i-ph-arrows-in" color="neutral" variant="ghost" size="md" class="rounded-none" aria-label="Fit view" @click="view?.fit()" />
          </div>
        </div>
        <div class="absolute z-20 flex gap-1.5 right-3 bottom-[92px] sm:hidden">
          <UButton icon="i-ph-plus" color="neutral" variant="outline" size="sm" aria-label="Zoom in" @click="view?.zoomIn()" />
          <UButton icon="i-ph-minus" color="neutral" variant="outline" size="sm" aria-label="Zoom out" @click="view?.zoomOut()" />
          <UButton icon="i-ph-arrows-in" color="neutral" variant="outline" size="sm" aria-label="Fit view" @click="view?.fit()" />
        </div>
      </div>

      <!-- details: selected part, size summary, cut list, hardware, checks -->
      <PlanSheet
        v-model:snap="snap"
        :title="sel ? sel.name : 'Sizes &amp; quantities'"
        :subtitle="sel ? (selCut ? `${selCut.size} mm · × ${selCut.qty}` : 'not on the cut list') : summaryLine"
        :open="panelOpen"
        :peek="PEEK"
        panel-class="sm:bottom-3 sm:right-3 sm:top-3 sm:w-[21rem]"
        @settle="onSettle"
      >
        <template v-if="sel" #actions>
          <UButton icon="i-ph-x" color="neutral" variant="ghost" size="xs" aria-label="Clear selection" @click="selected = null" />
        </template>

        <section v-if="sel" id="selected-part" class="p-3 scroll-mt-3">
          <div class="rounded-lg ring ring-primary/40 bg-primary/5 p-3">
            <p class="text-xs font-semibold uppercase tracking-wide text-primary">
              Selected part
            </p>
            <p class="mt-0.5 font-semibold text-highlighted">
              {{ sel.name }}
            </p>
            <dl v-if="selCut" class="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              <dt class="text-muted">
                Size
              </dt>
              <dd class="text-highlighted tabular-num">
                {{ selCut.size }} mm
              </dd>
              <dt class="text-muted">
                Qty
              </dt>
              <dd class="text-highlighted tabular-num">
                {{ selCut.qty }}
              </dd>
              <dt class="text-muted">
                Material
              </dt>
              <dd class="text-highlighted">
                {{ selCut.material }}
              </dd>
            </dl>
            <p v-if="sel.note" class="mt-2 text-sm text-muted">
              {{ sel.note }}
            </p>
            <div class="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span class="text-xs text-muted">Shown in</span>
              <UButton
                v-for="v in selViews"
                :key="v.id"
                size="xs"
                :color="v.id === active ? 'primary' : 'neutral'"
                :variant="v.id === active ? 'soft' : 'outline'"
                @click="setView(v.id)"
              >
                {{ v.short }}
              </UButton>
            </div>
          </div>
        </section>

        <section class="p-3">
          <h2 class="text-sm font-semibold text-highlighted mb-2">
            Sizes
          </h2>
          <dl class="space-y-2 text-sm">
            <div v-for="r in d.summary" :key="r.label">
              <dt class="text-xs uppercase tracking-wide text-muted">
                {{ r.label }}
              </dt>
              <dd class="text-highlighted tabular-num">
                {{ r.value }}
              </dd>
            </div>
          </dl>
        </section>

        <section class="p-3">
          <div class="flex items-baseline justify-between gap-2 mb-2">
            <h2 class="text-sm font-semibold text-highlighted">
              Cut list (finished sizes, mm)
            </h2>
            <span class="text-xs text-muted tabular-num">{{ totalParts }} pieces</span>
          </div>
          <ul class="space-y-0.5 text-sm">
            <li v-for="r in d.cutList" :key="r.id">
              <button
                type="button"
                class="w-full text-left px-1.5 py-1 -mx-1.5 rounded-md transition-colors"
                :class="sel?.cut === r.id ? 'bg-primary/10 ring ring-primary/40' : partByCut.get(r.id) ? 'hover:bg-elevated' : 'cursor-default'"
                :aria-pressed="sel?.cut === r.id"
                @click="pickCut(r.id)"
              >
                <span class="flex items-baseline justify-between gap-2">
                  <span class="text-highlighted">{{ r.part }}</span>
                  <span class="text-xs text-muted shrink-0 tabular-num">× {{ r.qty }}</span>
                </span>
                <span class="block text-xs text-muted tabular-num">
                  {{ r.size }} <span class="text-dimmed">·</span> {{ r.material }}
                </span>
              </button>
            </li>
          </ul>
        </section>

        <section class="p-3">
          <h2 class="text-sm font-semibold text-highlighted mb-2">
            Hardware
          </h2>
          <ul class="space-y-1.5 text-sm list-disc ps-4 marker:text-dimmed">
            <li v-for="h in d.hardware" :key="h">
              {{ h }}
            </li>
          </ul>
        </section>

        <section class="p-3">
          <h2 class="text-sm font-semibold text-highlighted mb-2">
            Check on site before cutting
          </h2>
          <ul class="space-y-1.5 text-sm list-disc ps-4 marker:text-dimmed">
            <li v-for="c in d.checks" :key="c">
              {{ c }}
            </li>
          </ul>
        </section>
      </PlanSheet>
    </main>

    <!-- print: every view laid out flat (the front twice: doors on, doors off), then the lists -->
    <div v-if="d" class="hidden print:block text-black">
      <h1 class="text-xl font-bold mb-1">
        {{ d.title }}
      </h1>
      <p class="mb-6 text-sm text-black/70">
        {{ d.intro }}
      </p>
      <section v-for="pv in printViews" :key="pv.key" class="mb-8 break-inside-avoid">
        <h2 class="text-base font-bold mb-2">
          {{ pv.title }}
        </h2>
        <p class="text-xs text-black/60 mb-2">
          {{ pv.caption }}
        </p>
        <UnitDrawing :model="d.model" :view="pv.id" :open="pv.open" units="both" flat class="rounded ring-1 ring-black/10" />
      </section>
      <section class="break-before-page">
        <h2 class="text-base font-bold mb-2">
          Sizes
        </h2>
        <dl class="mb-6 text-sm">
          <div v-for="r in d.summary" :key="r.label" class="flex gap-3">
            <dt class="w-24 shrink-0 text-black/60">
              {{ r.label }}
            </dt>
            <dd>{{ r.value }}</dd>
          </div>
        </dl>
        <h2 class="text-base font-bold mb-2">
          Cut list (finished sizes, mm)
        </h2>
        <table class="w-full text-sm border mb-6">
          <thead>
            <tr class="border-b border-black/20 bg-black/5 text-left">
              <th class="py-1.5 px-2 font-medium">
                Part
              </th>
              <th class="py-1.5 px-2 font-medium">
                Qty
              </th>
              <th class="py-1.5 px-2 font-medium">
                Size
              </th>
              <th class="py-1.5 px-2 font-medium">
                Material
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in d.cutList" :key="r.part" class="border-b border-black/10 last:border-0 align-top">
              <td class="py-1.5 px-2">
                {{ r.part }}
              </td>
              <td class="py-1.5 px-2 whitespace-nowrap">
                {{ r.qty }}
              </td>
              <td class="py-1.5 px-2">
                {{ r.size }}
              </td>
              <td class="py-1.5 px-2 text-black/70">
                {{ r.material }}
              </td>
            </tr>
          </tbody>
        </table>
        <div class="grid gap-6 sm:grid-cols-2">
          <div>
            <h2 class="text-base font-bold mb-2">
              Hardware
            </h2>
            <ul class="space-y-1.5 text-sm list-disc ps-4">
              <li v-for="h in d.hardware" :key="h">
                {{ h }}
              </li>
            </ul>
          </div>
          <div>
            <h2 class="text-base font-bold mb-2">
              Check on site
            </h2>
            <ul class="space-y-1.5 text-sm list-disc ps-4">
              <li v-for="c in d.checks" :key="c">
                {{ c }}
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>

    <div v-else class="py-16 text-center print:hidden">
      <p class="text-lg font-semibold text-highlighted">
        No carpenter drawings for {{ room?.name ?? 'this room' }} yet
      </p>
      <UButton :to="`/floor-plan/${roomId}`" class="mt-4" icon="i-ph-arrow-left">
        Back to the room
      </UButton>
    </div>
  </div>
</template>
