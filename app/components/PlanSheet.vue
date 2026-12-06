<script setup lang="ts">
// A floating details panel over the floor plan. Wide screens: a side panel that slides in and out.
// Phones: an iOS-style bottom sheet you drag (or tap) between peek, half and full.
// It never grows taller than its content, and the plan behind dims when it's fully open.
import type { SheetSnap } from '~/types/floor-plan'

const props = withDefaults(defineProps<{
  title: string
  subtitle?: string
  open?: boolean // shown, or slid away (off the right on wide screens, below the edge on phones)
  peek?: number // px showing when folded: handle + one line
  panelClass?: string // wide-screen size and position
}>(), { open: true, peek: 76, panelClass: '' })

const snap = defineModel<SheetSnap>('snap', { default: 'peek' })
const emit = defineEmits<{ settle: [snap: SheetSnap, height: number] }>()

const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)' // the curve iOS sheets settle on
const root = ref<HTMLElement | null>(null)
const handle = ref<HTMLElement | null>(null)
const body = ref<HTMLElement | null>(null)
const phone = ref(false)
const hostH = ref(0) // the plan area the sheet sits in
const contentH = ref(0) // handle + content, so the sheet stops where the content does
const drag = ref<number | null>(null) // live height while dragging
const entered = ref(false) // slides up from below the first time it appears

const maxH = computed(() => Math.max(props.peek, Math.min(hostH.value - 12, contentH.value || Infinity)))
const halfH = computed(() => Math.min(Math.round(hostH.value * 0.5), maxH.value))
function heightOf(k: SheetSnap) {
  return k === 'peek' ? props.peek : k === 'half' ? halfH.value : maxH.value
}
const shown = computed(() => (entered.value && props.open ? drag.value ?? heightOf(snap.value) : 0))
const style = computed(() => phone.value
  ? {
      height: `${maxH.value}px`,
      transform: `translateY(${shown.value ? maxH.value - shown.value : maxH.value + 24}px)`, // closed: fully below, shadow too
      transition: drag.value === null ? `transform 500ms ${EASE}` : 'none',
    }
  : {})
const dim = computed(() => phone.value && entered.value && props.open && maxH.value > halfH.value + 40 && (drag.value ?? heightOf(snap.value)) > halfH.value + 20)

let ro: ResizeObserver | null = null
let mq: MediaQueryList | null = null
const onMq = () => (phone.value = !mq!.matches)
function measure() {
  hostH.value = root.value?.parentElement?.clientHeight ?? 0
  const inner = body.value?.firstElementChild as HTMLElement | null
  contentH.value = (handle.value?.offsetHeight ?? 0) + (inner?.scrollHeight ?? body.value?.scrollHeight ?? 0) + 2
}
onMounted(() => {
  mq = window.matchMedia('(min-width: 640px)')
  onMq()
  mq.addEventListener('change', onMq)
  ro = new ResizeObserver(measure)
  if (root.value?.parentElement) ro.observe(root.value.parentElement)
  if (body.value?.firstElementChild) ro.observe(body.value.firstElementChild)
  measure()
  requestAnimationFrame(() => requestAnimationFrame(() => (entered.value = true)))
})
onBeforeUnmount(() => {
  ro?.disconnect()
  mq?.removeEventListener('change', onMq)
})

function setSnap(k: SheetSnap) {
  measure() // content may have just changed (a new room), and the observer reports a frame late
  if (k === 'full' && maxH.value <= halfH.value) k = 'half'
  snap.value = k
  emit('settle', k, heightOf(k))
}
function toggle() {
  setSnap(snap.value === 'peek' ? 'half' : 'peek')
}
defineExpose({ setSnap, phone, heightOf })

// drag: follows the finger, then settles on the nearest stop; a quick flick goes one stop further
let start: { y: number, h: number } | null = null
let lastMove = { y: 0, t: 0 }
let dragged = false
function onDown(e: PointerEvent) {
  if (!phone.value) return
  start = { y: e.clientY, h: heightOf(snap.value) }
  lastMove = { y: e.clientY, t: e.timeStamp }
  dragged = false
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function onMove(e: PointerEvent) {
  if (!start) return
  const dy = e.clientY - start.y
  if (Math.abs(dy) > 4) dragged = true
  if (!dragged) return
  let h = start.h - dy
  if (h > maxH.value) h = maxH.value + (h - maxH.value) * 0.2 // rubber-band past either end, like iOS
  if (h < props.peek) h = props.peek - (props.peek - h) * 0.2
  drag.value = h
  lastMove = { y: e.clientY, t: e.timeStamp }
}
function onUp(e: PointerEvent) {
  if (!start) return
  const h = drag.value
  const v = (e.clientY - lastMove.y) / Math.max(1, e.timeStamp - lastMove.t) // px/ms, + is down
  start = null
  drag.value = null
  if (!dragged || h === null) return toggle()
  const order: SheetSnap[] = maxH.value > halfH.value ? ['peek', 'half', 'full'] : ['peek', 'half']
  let k = order.reduce((a, b) => (Math.abs(heightOf(b) - h) < Math.abs(heightOf(a) - h) ? b : a))
  if (Math.abs(v) > 0.5) {
    const i = order.indexOf(k)
    const cur = heightOf(k)
    if (v < 0 && h >= cur && i < order.length - 1) k = order[i + 1]!
    else if (v > 0 && h <= cur && i > 0) k = order[i - 1]!
  }
  setSnap(k)
}
</script>

<template>
  <!-- phones: dim the plan behind a fully open sheet; tap it to bring the sheet back down -->
  <div
    class="sm:hidden absolute inset-0 z-[9] bg-black transition-opacity duration-500 motion-reduce:transition-none"
    :class="dim ? 'opacity-40' : 'opacity-0 pointer-events-none'"
    aria-hidden="true"
    @click="setSnap('half')"
  />
  <aside
    ref="root"
    class="absolute z-10 flex flex-col overflow-hidden plan-panel backdrop-blur shadow-lg ring ring-default
           inset-x-0 bottom-0 rounded-t-2xl
           sm:inset-x-auto sm:rounded-lg sm:!h-auto
           sm:transition-[translate,opacity] sm:duration-500 sm:ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:!transition-none"
    :class="[panelClass, open ? '' : 'sm:translate-x-[calc(100%+1rem)] sm:opacity-0 sm:pointer-events-none']"
    :style="style"
    :aria-hidden="!open"
  >
    <div
      ref="handle"
      class="sm:hidden shrink-0 touch-none select-none cursor-grab active:cursor-grabbing px-4 pt-2 pb-3"
      role="button"
      :aria-expanded="snap !== 'peek'"
      :aria-label="`${title}: ${snap === 'peek' ? 'show' : 'fold'} details`"
      tabindex="0"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @keydown.enter.prevent="toggle"
      @keydown.space.prevent="toggle"
    >
      <div class="mx-auto h-1.5 w-10 rounded-full bg-accented" />
      <div class="mt-2.5 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <p class="text-sm font-semibold text-highlighted truncate">
            {{ title }}
          </p>
          <p v-if="subtitle" class="text-xs text-muted truncate">
            {{ subtitle }}
          </p>
        </div>
        <div class="flex items-center gap-1 shrink-0" @pointerdown.stop>
          <slot name="actions" />
          <UIcon name="i-ph-caret-up" class="size-5 text-muted transition-transform duration-500" :class="snap === 'peek' ? '' : 'rotate-180'" />
        </div>
      </div>
    </div>
    <div ref="body" class="flex-1 min-h-0 overflow-y-auto overscroll-contain border-t border-default sm:border-t-0 pb-[env(safe-area-inset-bottom)] sm:pb-0">
      <div class="flex flex-col divide-y divide-default">
        <slot />
      </div>
    </div>
  </aside>
</template>
