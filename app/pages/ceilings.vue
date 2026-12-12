<script setup lang="ts">
// Every false ceiling of Flat 06 in one 3D view: looking up from under the whole flat, or standing in any room.
// ?room=<id> steps into a room.
import planJson from '~/data/flat06-plan.json'
import type { PlanData } from '~/types/floor-plan'

const plan = planJson as unknown as PlanData
const route = useRoute()
const router = useRouter()
const options = chosenInteriors()

const ROOMS = Object.values(CEILINGS).map(d => ({ id: d.room, name: plan.rooms.find(r => r.id === d.room)?.name ?? d.title }))
const room = computed<string | null>({
  get: () => (typeof route.query.room === 'string' && CEILINGS[route.query.room] ? route.query.room : null),
  set: v => router.replace({ query: { ...route.query, room: v ?? undefined } }),
})
const current = computed(() => (room.value ? CEILINGS[room.value] ?? null : null))
const qty = computed(() => (current.value ? ceilingQuantities(plan, current.value) : null))
const total = computed(() => Object.values(CEILINGS).reduce((t, d) => {
  const q = ceilingQuantities(plan, d)
  return { board: t.board + q.bandSqft + q.raftSqft, cove: t.cove + q.coveFt, lights: t.lights + q.lights }
}, { board: 0, cove: 0, lights: 0 }))

useHead(() => ({
  title: `FlatBuy — ${current.value ? `${ROOMS.find(r => r.id === room.value)?.name} ceiling` : 'All ceilings'} in 3D`,
  meta: [{ name: 'description', content: 'Every false ceiling of Flat 06 in one 3D view: the glowing wall slots, strips and linear lights, room by room.' }],
}))
</script>

<template>
  <div class="h-dvh flex flex-col overflow-hidden bg-default text-default">
    <header class="shrink-0 border-b border-default px-2 sm:px-4 py-2 flex items-center gap-2 sm:gap-3">
      <UButton to="/false-ceiling" variant="ghost" color="neutral" size="sm" icon="i-ph-arrow-left" aria-label="Back to the false ceiling guide" />
      <div class="min-w-0 flex-1">
        <h1 class="text-base sm:text-lg font-bold text-highlighted leading-tight truncate">
          All ceilings in 3D
        </h1>
        <p class="text-xs text-muted truncate">
          <template v-if="current && qty">
            {{ ROOMS.find(r => r.id === room)?.name }} · {{ qty.bandSqft + qty.raftSqft }} sq ft board{{ qty.coveFt ? ` · ${qty.coveFt} ft LED` : '' }} · {{ qty.lights }} linear lights
          </template>
          <template v-else>
            Flat 06 · {{ ROOMS.length }} rooms · {{ total.board }} sq ft board · {{ total.cove }} ft LED · {{ total.lights }} linear lights
          </template>
        </p>
      </div>
      <UButton
        v-if="room"
        :to="`/floor-plan/${room}?view=ceiling`"
        icon="i-ph-lamp-pendant"
        color="neutral"
        variant="outline"
        size="sm"
        aria-label="This room's ceiling plan"
      >
        <span class="hidden sm:inline">Ceiling plan</span>
      </UButton>
      <ColorModeButton />
    </header>

    <nav class="shrink-0 border-b border-default px-2 sm:px-4 py-2 flex gap-1.5 overflow-x-auto" aria-label="Rooms">
      <UButton
        size="sm"
        icon="i-ph-buildings"
        :color="!room ? 'primary' : 'neutral'"
        :variant="!room ? 'solid' : 'outline'"
        :aria-pressed="!room"
        class="shrink-0"
        @click="room = null"
      >
        Whole flat
      </UButton>
      <UButton
        v-for="r in ROOMS"
        :key="r.id"
        size="sm"
        :color="room === r.id ? 'primary' : 'neutral'"
        :variant="room === r.id ? 'solid' : 'outline'"
        :aria-pressed="room === r.id"
        class="shrink-0"
        @click="room = r.id"
      >
        {{ r.name }}
      </UButton>
    </nav>

    <main class="relative flex-1 min-h-0">
      <ClientOnly>
        <LazyCeilingView3D :plan="plan" :room="room" :options="options" whole />
      </ClientOnly>
    </main>
  </div>
</template>
