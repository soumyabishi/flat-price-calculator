<script setup lang="ts">
// A floating details panel over the floor plan, on Nuxt UI's Drawer.
// Wide screens: a side panel that slides in and out. Phones: a bottom sheet you drag between peek, half and full.
import type { SheetSnap } from '~/types/floor-plan'

const props = withDefaults(defineProps<{
  title: string
  subtitle?: string
  open?: boolean // shown, or slid away (off the right on wide screens, below the edge on phones)
  peek?: number // px showing when folded: handle + one line
  panelClass?: string // wide-screen size and position
}>(), { open: true, peek: 92, subtitle: undefined, panelClass: '' })

const emit = defineEmits<{ settle: [snap: SheetSnap, height: number] }>()

const HALF = 0.45 // fraction of the viewport the half-open sheet takes
const FULL = 0.95

const snap = defineModel<SheetSnap>('snap', { default: 'peek' })
const phone = ref(false)
const mounted = ref(false)
const activeSnap = ref<string | number | null>(null)

const direction = computed(() => (phone.value ? 'bottom' : 'right') as 'bottom' | 'right')
const snapPoints = computed(() => (phone.value ? [toPoint('peek'), HALF, FULL] : undefined))
const drawerOpen = computed(() => mounted.value && props.open)
const dim = computed(() => phone.value && props.open && snap.value === 'full')

function toPoint(k: SheetSnap): string | number {
  return k === 'peek' ? `${props.peek}px` : k === 'half' ? HALF : FULL
}
function snapFrom(v: string | number): SheetSnap {
  if (typeof v === 'string') return 'peek'
  return Math.abs(Number(v) - HALF) < Math.abs(Number(v) - FULL) ? 'half' : 'full'
}
function heightOf(k: SheetSnap) {
  const H = typeof window !== 'undefined' ? window.innerHeight : 800
  return k === 'peek' ? props.peek : Math.round((k === 'half' ? HALF : FULL) * H)
}
function setSnap(k: SheetSnap) {
  snap.value = k
  activeSnap.value = toPoint(k)
  emit('settle', k, heightOf(k))
}
function onSnapPoint(v: string | number | null) {
  if (v === null) return
  const k = snapFrom(v)
  activeSnap.value = v
  if (k === snap.value) return
  snap.value = k
  emit('settle', k, heightOf(k))
}

// !-suffixed so our placement wins over the drawer theme's own offsets
const contentClass = computed(() => ['plan-panel', 'sm:bottom-auto!', ...props.panelClass.split(' ').filter(Boolean).map(c => `${c}!`)].join(' '))

const ui = computed(() => ({
  content: contentClass.value || undefined,
  container: 'p-0! w-full h-full min-h-0 flex flex-col',
  header: 'shrink-0 px-4 py-2',
  body: 'flex-1 min-h-0! overflow-y-auto',
}))

onMounted(() => {
  phone.value = !window.matchMedia('(min-width: 640px)').matches
  activeSnap.value = toPoint(snap.value)
  mounted.value = true
})

watch(snap, (k) => {
  if (!phone.value) return
  activeSnap.value = toPoint(k)
})

defineExpose({ setSnap, phone, heightOf })
</script>

<template>
  <!-- phones: dim the plan behind a fully open sheet; tap it to bring the sheet back down -->
  <div
    class="sm:hidden absolute inset-0 z-[9] bg-black transition-opacity duration-500 motion-reduce:transition-none"
    :class="dim ? 'opacity-40' : 'opacity-0 pointer-events-none'"
    aria-hidden="true"
    @click="setSnap('half')"
  />
  <UDrawer
    :direction="direction"
    :snap-points="snapPoints"
    :active-snap-point="phone ? activeSnap : undefined"
    :handle="phone"
    :handle-only="phone"
    :modal="false"
    :overlay="false"
    :dismissible="false"
    :no-body-styles="true"
    :title="title"
    :description="subtitle"
    :ui="ui"
    @update:active-snap-point="onSnapPoint"
  >
    <template #actions>
      <slot name="actions" />
    </template>
    <template #body>
      <div class="flex flex-col divide-y divide-default">
        <slot />
      </div>
    </template>
  </UDrawer>
</template>
