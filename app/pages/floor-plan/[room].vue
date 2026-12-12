<script setup lang="ts">
// One room's interior plan: your furniture to scale, the clearances that matter, and the switch points it keeps, moves or adds.
import planJson from '~/data/flat06-plan.json'
import type { InteriorPointKind, PlanData, SheetSnap } from '~/types/floor-plan'

const plan = planJson as unknown as PlanData
const route = useRoute()
const roomId = computed(() => String(route.params.room))
const room = computed(() => plan.rooms.find(r => r.id === roomId.value) ?? null)
const interior = computed(() => INTERIORS[roomId.value] ?? null)

const optionId = ref(interior.value?.chosen ?? '')
watch(roomId, () => (optionId.value = interior.value?.chosen ?? ''))
const option = computed(() => interior.value?.options.find(o => o.id === optionId.value) ?? interior.value?.options[0] ?? null)
const interiors = computed(() => (option.value ? { [roomId.value]: option.value } : {}))

// floor plan, ceiling plan, or the ceiling in 3D; ?view=ceiling / ?view=3d
type Mode = 'floor' | 'ceiling' | '3d'
const router = useRouter()
const ceiling = computed(() => CEILINGS[roomId.value] ?? null)
const mode = computed<Mode>({
  get: () => (ceiling.value && (route.query.view === 'ceiling' || route.query.view === '3d') ? route.query.view : 'floor'),
  set: v => router.replace({ query: { ...route.query, view: v === 'floor' ? undefined : v } }),
})
const isCeil = computed(() => mode.value !== 'floor')
const MODES: { k: Mode, label: string, icon: string }[] = [
  { k: 'floor', label: 'Floor', icon: 'i-ph-armchair' },
  { k: 'ceiling', label: 'Ceiling', icon: 'i-ph-lamp-pendant' },
  { k: '3d', label: '3D', icon: 'i-ph-cube' },
]

useHead(() => ({
  title: `FlatBuy — ${room.value?.name ?? 'Room'} ${route.query.view === 'ceiling' ? 'ceiling plan' : route.query.view === '3d' ? 'ceiling in 3D' : 'interior plan'}`,
  meta: [{ name: 'description', content: `Interior plan for ${room.value?.name ?? 'a room'} of Flat 06: furniture sizes, clearances and the switch points to keep, move or add.` }],
}))

const view = ref<{ zoomIn: () => void, zoomOut: () => void, fit: () => void, reveal: (id: string, bottomInset: number) => void } | null>(null)
const hot = ref<string | null>(null)
const showDims = ref(false) // the architect's room dimensions cross the furniture: off until asked for

const WALL = { n: 'north', s: 'south', e: 'east', w: 'west' } as const
const GROUPS: { k: InteriorPointKind, heading: string }[] = [
  { k: 'move', heading: 'Move' },
  { k: 'new', heading: 'New positions' },
  { k: 'light', heading: 'Reuse' },
  { k: 'keep', heading: 'Stays' },
]
const points = computed(() => GROUPS.map(g => ({ ...g, items: option.value?.points.filter(p => p.k === g.k) ?? [] })).filter(g => g.items.length))
const pointById = (id?: string) => option.value?.points.find(p => p.id === id)
const summary = computed(() => {
  if (isCeil.value && ceiling.value) {
    const q = ceilingQuantities(plan, ceiling.value)
    return `${q.bandSqft + q.raftSqft} sq ft board${ceiling.value.raft ? ' (with floating panel)' : ''}${q.coveFt ? ` · ${q.coveFt} ft LED` : ''} · ${q.downlights} downlights`
  }
  const n = option.value?.items.filter(i => !i.part).length ?? 0
  const m = option.value?.points.filter(p => p.k !== 'keep').length ?? 0
  return `${n} pieces of furniture · ${m} point${m === 1 ? '' : 's'} to change`
})

// details panel: a side panel on wide screens, an iOS-style bottom sheet on phones (PlanSheet)
const panelOpen = ref(true) // wide screens
const snap = ref<SheetSnap>('peek')
const PEEK = 76
// keep the room above the sheet when it opens part-way; refit when it folds away
function onSettle(k: SheetSnap, h: number) {
  if (k === 'half') view.value?.reveal(roomId.value, h - PEEK)
  else if (k === 'peek') view.value?.fit()
}
</script>

<template>
  <div class="h-dvh flex flex-col overflow-hidden bg-default text-default">
    <header class="shrink-0 border-b border-default px-2 sm:px-4 py-2 flex items-center gap-3">
      <div class="flex items-center gap-1 sm:gap-2 min-w-0 flex-1">
        <UButton to="/floor-plan" variant="ghost" color="neutral" size="sm" icon="i-ph-arrow-left" aria-label="Back to the floor plan" />
        <div class="min-w-0">
          <h1 class="text-base sm:text-lg font-bold text-highlighted leading-tight truncate">
            {{ room?.name ?? 'Room' }}<span v-if="option" class="font-normal text-muted"> — {{ option.name }}</span>
          </h1>
          <p class="text-xs text-muted truncate">
            {{ option?.title ?? 'Flat 06 · interior plan' }}
          </p>
        </div>
      </div>
      <UFieldGroup v-if="ceiling" size="sm">
        <UButton
          v-for="m in MODES"
          :key="m.k"
          :icon="m.icon"
          :color="mode === m.k ? 'primary' : 'neutral'"
          :variant="mode === m.k ? 'solid' : 'outline'"
          :aria-pressed="mode === m.k"
          :aria-label="m.label"
          @click="mode = m.k"
        >
          <span class="hidden sm:inline">{{ m.label }}</span>
        </UButton>
      </UFieldGroup>
      <UButton
        v-if="unitsFor(roomId).length"
        :to="`/drawings/${roomId}`"
        icon="i-ph-ruler"
        color="primary"
        variant="soft"
        size="sm"
        aria-label="Carpenter drawings"
      >
        <span class="hidden sm:inline">Carpenter drawings</span>
      </UButton>
      <UButton
        v-if="room && option"
        class="hidden sm:inline-flex"
        :icon="panelOpen ? 'i-ph-sidebar-simple-fill' : 'i-ph-sidebar-simple'"
        color="neutral"
        variant="ghost"
        size="sm"
        :aria-label="panelOpen ? 'Hide details' : 'Show details'"
        :aria-pressed="panelOpen"
        @click="panelOpen = !panelOpen"
      >
        Details
      </UButton>
      <div class="flex items-center gap-1 sm:hidden">
        <UButton icon="i-ph-arrows-in" color="neutral" variant="outline" size="sm" aria-label="Fit room" @click="view?.fit()" />
        <ColorModeButton />
      </div>
    </header>

    <main v-if="room && option" class="relative flex-1 min-h-0 overflow-hidden">
      <div
        class="absolute inset-x-0 top-0 bottom-[76px] sm:bottom-0 sm:transition-[right] sm:duration-500 sm:ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
        :class="panelOpen ? 'sm:right-[22rem]' : 'sm:right-0'"
      >
        <ClientOnly v-if="mode === '3d' && ceiling">
          <LazyCeilingView3D :plan="plan" :room="roomId" :options="interiors" />
        </ClientOnly>
        <UButton
          v-if="mode === '3d'"
          :to="`/ceilings?room=${roomId}`"
          icon="i-ph-buildings"
          size="sm"
          color="neutral"
          variant="outline"
          class="absolute z-10 right-2 top-2 sm:right-3 sm:top-3 backdrop-blur"
        >
          All ceilings
        </UButton>
        <FloorPlanCanvas
          v-else
          ref="view"
          :plan="plan"
          :focus="roomId"
          :interiors="interiors"
          :highlight="hot"
          :show-dims="showDims && !isCeil"
          :ceiling="isCeil ? ceiling : null"
          show-furniture
          show-labels
          @hot="hot = $event"
        />
        <PlanCompass v-if="mode !== '3d'" class="absolute z-[5] pointer-events-none select-none left-2 top-2 sm:top-auto sm:left-3 sm:bottom-3" :size="56" />
        <div v-if="mode !== '3d'" class="absolute z-20 hidden sm:flex flex-col items-center gap-1.5 right-3 bottom-3">
          <div class="flex flex-col items-center rounded-xl shadow-lg ring ring-default plan-panel backdrop-blur overflow-hidden">
            <UButton icon="i-ph-plus" color="neutral" variant="ghost" size="md" class="rounded-none" aria-label="Zoom in" @click="view?.zoomIn()" />
            <div class="h-px w-full bg-inverted/20 dark:bg-white/10" />
            <UButton icon="i-ph-minus" color="neutral" variant="ghost" size="md" class="rounded-none" aria-label="Zoom out" @click="view?.zoomOut()" />
            <div class="h-px w-full bg-inverted/20 dark:bg-white/10" />
            <UButton icon="i-ph-arrows-in" color="neutral" variant="ghost" size="md" class="rounded-none" aria-label="Fit room" @click="view?.fit()" />
            <div class="h-px w-full bg-inverted/20 dark:bg-white/10" />
            <ColorModeButton class="rounded-none" />
          </div>
        </div>
      </div>

      <!-- details: furniture, switch points, notes -->
      <PlanSheet
        v-model:snap="snap"
        :title="isCeil ? 'Ceiling plan' : 'Plan details'"
        :subtitle="summary"
        :open="panelOpen"
        :peek="PEEK"
        panel-class="sm:bottom-3 sm:right-3 sm:top-3 sm:w-[21rem]"
        @settle="onSettle"
      >
        <CeilingPanel v-if="isCeil && ceiling" v-model:hot="hot" :plan="plan" :design="ceiling" :in3d="mode === '3d'" />
        <template v-else>
        <section class="p-3">
          <div class="flex items-center justify-between gap-2">
            <p class="text-xs font-semibold uppercase tracking-wide text-muted">
              Options
            </p>
            <USwitch v-model="showDims" label="Room dimensions" size="sm" />
          </div>
          <div class="mt-2 flex flex-wrap gap-1.5">
            <UButton
              v-for="o in interior!.options"
              :key="o.id"
              size="xs"
              :color="o.id === option.id ? 'primary' : 'neutral'"
              :variant="o.id === option.id ? 'solid' : 'outline'"
              :aria-pressed="o.id === option.id"
              @click="optionId = o.id"
            >
              {{ o.name }}<span v-if="o.id === interior!.chosen" class="opacity-80"> · chosen</span>
            </UButton>
          </div>
          <p class="mt-2 text-xs text-muted">
            Room {{ room.size }} · drawn from {{ option.source ?? 'your layout' }}
          </p>
        </section>

        <section class="p-3">
          <h2 class="text-sm font-semibold text-highlighted mb-2">
            Furniture
          </h2>
          <ul class="space-y-0.5 text-sm">
            <li
              v-for="it in option.items.filter(i => !i.part)"
              :key="it.id"
              class="rounded-md px-1.5 py-1 -mx-1.5 cursor-default"
              :class="hot === it.id ? 'bg-elevated' : ''"
              @mouseenter="hot = it.id"
              @mouseleave="hot = null"
            >
              <div class="flex items-baseline justify-between gap-2">
                <span class="text-highlighted">{{ it.label }}<span v-if="it.optional" class="text-muted"> (optional)</span></span>
                <span v-if="it.size" class="tabular-num text-xs text-muted shrink-0">{{ it.size }}</span>
              </div>
              <p v-if="it.note" class="text-xs text-muted">
                {{ it.note }}
              </p>
            </li>
          </ul>
        </section>

        <section class="p-3">
          <h2 class="text-sm font-semibold text-highlighted">
            Switches &amp; points
          </h2>
          <p class="mt-1 mb-2 text-xs text-muted flex flex-wrap gap-x-3 gap-y-1.5">
            <span v-for="(k, id) in POINT_KINDS" :key="id" class="inline-flex items-center gap-1.5">
              <InteriorSymbol sym="elec:switch" :status="id" :size="16" />{{ k.label }}
            </span>
          </p>
          <div v-for="g in points" :key="g.k" class="mt-3 first:mt-0">
            <h3 class="text-xs font-semibold uppercase tracking-wide" :style="{ color: POINT_KINDS[g.k].color }">
              {{ g.heading }}
            </h3>
            <ul class="mt-1 space-y-0.5 text-sm">
              <li
                v-for="pt in g.items"
                :key="pt.id"
                class="rounded-md px-1.5 py-1 -mx-1.5 cursor-default"
                :class="hot === pt.id ? 'bg-elevated' : ''"
                @mouseenter="hot = pt.id"
                @mouseleave="hot = null"
              >
                <div class="flex items-center gap-2">
                  <InteriorSymbol :sym="pt.sym" :status="pt.k" :size="20" />
                  <span class="font-semibold tabular-num shrink-0 text-xs" :style="{ color: POINT_KINDS[pt.k].color }">{{ pt.id }}</span>
                  <span class="text-highlighted">{{ pt.label }}</span>
                  <span v-if="pt.to" class="ms-auto shrink-0 text-xs font-semibold" :style="{ color: POINT_KINDS.new.color }">→ {{ pt.to }}</span>
                </div>
                <p class="text-xs text-muted ps-7">
                  <span v-if="pt.wall">{{ WALL[pt.wall] }} wall</span><span v-if="pt.wall && pt.height"> · </span><span v-if="pt.height">{{ pt.height }} above the floor</span><span v-if="(pt.wall || pt.height) && pt.note"> · </span>{{ pt.note }}<span v-if="pt.to && pointById(pt.to)"> · becomes {{ pointById(pt.to)!.label }}</span>
                </p>
              </li>
            </ul>
          </div>
        </section>

        <section v-for="n in option.notes" :key="n.heading" class="p-3">
          <h2 class="text-sm font-semibold text-highlighted mb-1.5">
            {{ n.heading }}
          </h2>
          <ul class="space-y-1.5 text-sm text-default list-disc ps-4 marker:text-dimmed">
            <li v-for="(l, i) in n.lines" :key="i">
              {{ l }}
            </li>
          </ul>
        </section>
        </template>
      </PlanSheet>
    </main>

    <main v-else class="flex-1 grid place-items-center p-6 text-center">
      <div>
        <p class="text-lg font-semibold text-highlighted">
          No interior plan for {{ room?.name ?? 'this room' }} yet
        </p>
        <p class="mt-1 text-sm text-muted">
          Rooms with a plan so far: {{ Object.keys(INTERIORS).map(id => plan.rooms.find(r => r.id === id)?.name ?? id).join(', ') }}.
        </p>
        <UButton to="/floor-plan" class="mt-4" icon="i-ph-arrow-left">
          Back to the floor plan
        </UButton>
      </div>
    </main>
  </div>
</template>
