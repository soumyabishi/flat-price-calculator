<script setup lang="ts">
// Canvas renderer for the Flat 06 typical floor plan.
// Plan units: 1 unit = 10 mm, origin top-left, x → east, y → south.

import type { PlanData, PlanText } from '~/types/floor-plan'

const props = withDefaults(defineProps<{
  plan: PlanData
  selected?: string | null
  showDims?: boolean
  showMep?: boolean
  showFurniture?: boolean
  units?: 'ftin' | 'mm'
}>(), { selected: null, showDims: true, showMep: false, showFurniture: false, units: 'ftin' })

const emit = defineEmits<{ select: [id: string | null] }>()

const wrap = ref<HTMLDivElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const hover = ref<string | null>(null)
const colorMode = useColorMode()

const PAD = 24
let s = 1
let tx = 0
let ty = 0
let fitScale = 1
let cssW = 0
let cssH = 0
let paths: { openings: Path2D, dims: Path2D, furn: Path2D, furnFill: Path2D } | null = null

// mm → feet-and-inches, rounded to the nearest ½"
function ftIn(mmText: string) {
  const half = Math.round(Number(mmText) / 25.4 * 2)
  const ft = Math.floor(half / 24)
  const rest = half - ft * 24
  const inch = `${Math.floor(rest / 2)}${rest % 2 ? '½' : ''}"`
  return ft ? `${ft}'${inch}` : inch
}

const MEP_COLOR = { e: '#d97706', p: '#2563eb', f: '#dc2626' } as const

function palette() {
  const dark = colorMode.value === 'dark'
  return dark
    ? { bg: '#171717', wall: '#737373', wallEdge: '#a3a3a3', line: '#d4d4d4', thin: '#737373', dim: '#a3a3a3', dimText: '#d4d4d4', label: '#fafafa', sub: '#d4d4d4', furn: '#525252', hover: 'rgba(250,250,250,.07)', sel: 'rgba(74,222,128,.16)', selEdge: '#4ade80' }
    : { bg: '#ffffff', wall: '#b5b5b5', wallEdge: '#6b6b6b', line: '#262626', thin: '#a3a3a3', dim: '#737373', dimText: '#404040', label: '#171717', sub: '#404040', furn: '#c4c4c4', hover: 'rgba(23,23,23,.05)', sel: 'rgba(22,163,74,.14)', selEdge: '#16a34a' }
}

function buildPaths() {
  paths = {
    openings: new Path2D(props.plan.openings),
    dims: new Path2D(props.plan.dims),
    furn: new Path2D(props.plan.furniture),
    furnFill: new Path2D(props.plan.furnitureFill),
  }
}

function fit() {
  if (!cssW || !cssH) return
  const { width: W, height: H } = props.plan
  fitScale = Math.min((cssW - PAD * 2) / W, (cssH - PAD * 2) / H)
  s = fitScale
  tx = (cssW - W * s) / 2
  ty = (cssH - H * s) / 2
  draw()
}

function zoomAt(f: number, cx: number, cy: number) {
  const ns = Math.min(Math.max(s * f, fitScale * 0.8), fitScale * 8)
  tx = cx - (cx - tx) * (ns / s)
  ty = cy - (cy - ty) * (ns / s)
  s = ns
  draw()
}

function text(ctx: CanvasRenderingContext2D, t: PlanText, color: string, weight = 500, scale = 0.82) {
  ctx.save()
  ctx.translate(t.x, t.y)
  if (t.d === -1) ctx.rotate(-Math.PI / 2)
  else if (t.d === 1) ctx.rotate(Math.PI / 2)
  ctx.fillStyle = color
  ctx.font = `${weight} ${t.s * scale}px Figtree, system-ui, sans-serif`
  ctx.textBaseline = 'alphabetic'
  t.t.split('\n').forEach((line, i) => ctx.fillText(line, 0, i * t.s * 1.15))
  ctx.restore()
}

function draw() {
  const c = canvas.value
  if (!c || !paths) return
  const ctx = c.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  const p = palette()
  const px = 1 / s // one screen pixel in plan units

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = p.bg
  ctx.fillRect(0, 0, cssW, cssH)
  ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  // room highlight
  for (const r of props.plan.rooms) {
    const on = r.id === props.selected
    if (!on && r.id !== hover.value) continue
    const [x, y, w, h] = r.rect as [number, number, number, number]
    ctx.fillStyle = on ? p.sel : p.hover
    ctx.fillRect(x, y, w, h)
    if (on) {
      ctx.strokeStyle = p.selEdge
      ctx.lineWidth = 2 * px
      ctx.strokeRect(x, y, w, h)
    }
  }

  // architect's furniture
  if (props.showFurniture) {
    ctx.strokeStyle = p.furn
    ctx.lineWidth = 0.8 * px
    ctx.stroke(paths.furn)
    ctx.fillStyle = p.furn
    ctx.fill(paths.furnFill)
  }

  // doors, windows, fixtures
  ctx.strokeStyle = p.line
  ctx.lineWidth = Math.max(0.9 * px, 0.6)
  ctx.stroke(paths.openings)

  // walls
  ctx.fillStyle = p.wall
  ctx.strokeStyle = p.wallEdge
  ctx.lineWidth = 0.8 * px
  for (const w of props.plan.walls) {
    const [x, y, ww, hh] = w as [number, number, number, number]
    ctx.fillRect(x, y, ww, hh)
  }

  // dimensions
  if (props.showDims) {
    ctx.strokeStyle = p.dim
    ctx.lineWidth = 0.8 * px
    ctx.stroke(paths.dims)
    ctx.beginPath()
    for (const [x, y, w, h] of props.plan.ticks as [number, number, number, number][]) {
      ctx.moveTo(x, y + h)
      ctx.lineTo(x + w, y)
    }
    ctx.lineWidth = 1.4 * px
    ctx.stroke()
    for (const t of props.plan.dimTexts) {
      text(ctx, props.units === 'mm' ? t : { ...t, t: ftIn(t.t) }, p.dimText, 500, 0.72)
    }
  }

  // room names + sizes
  for (const t of props.plan.labels) {
    const isName = /[A-Z]{3}/.test(t.t) && !/WIDE$/.test(t.t)
    text(ctx, t, isName ? p.label : p.sub, isName ? 700 : 500, 0.78)
  }
  for (const t of props.plan.misc) text(ctx, t, p.sub, 500, 0.7)

  // electrical, power and fire points
  if (props.showMep) {
    const fs = Math.max(11 * px, 9)
    ctx.font = `600 ${fs}px Figtree, system-ui, sans-serif`
    ctx.textBaseline = 'middle'
    for (const m of props.plan.mep) {
      const col = MEP_COLOR[m.s]
      ctx.beginPath()
      ctx.arc(m.x, m.y, Math.max(4 * px, 3), 0, Math.PI * 2)
      ctx.fillStyle = col
      ctx.fill()
      ctx.lineWidth = 1.5 * px
      ctx.strokeStyle = p.bg
      ctx.stroke()
      ctx.lineWidth = 3 * px
      ctx.strokeText(m.l, m.x + 6 * px, m.y)
      ctx.fillStyle = col
      ctx.fillText(m.l, m.x + 6 * px, m.y)
    }
  }
}

function resize() {
  const w = wrap.value
  const c = canvas.value
  if (!w || !c) return
  const dpr = window.devicePixelRatio || 1
  cssW = w.clientWidth
  cssH = w.clientHeight
  c.width = Math.round(cssW * dpr)
  c.height = Math.round(cssH * dpr)
  c.style.width = cssW + 'px'
  c.style.height = cssH + 'px'
  fit()
}

function roomAt(cx: number, cy: number) {
  const x = (cx - tx) / s
  const y = (cy - ty) / s
  const r = props.plan.rooms.find(({ rect: [rx = 0, ry = 0, rw = 0, rh = 0] }) => x >= rx && x <= rx + rw && y >= ry && y <= ry + rh)
  return r ? r.id : null
}

// pointer handling: drag to pan, pinch to zoom, tap to select
const pointers = new Map<number, { x: number, y: number }>()
let last: { x: number, y: number } | null = null
let moved = 0
let pinch: number | null = null

function local(e: PointerEvent | WheelEvent) {
  const b = canvas.value!.getBoundingClientRect()
  return { x: e.clientX - b.left, y: e.clientY - b.top }
}

function onDown(e: PointerEvent) {
  canvas.value?.setPointerCapture(e.pointerId)
  const pt = local(e)
  pointers.set(e.pointerId, pt)
  last = pt
  moved = 0
}

function onMove(e: PointerEvent) {
  const pt = local(e)
  if (!pointers.has(e.pointerId)) {
    const h = roomAt(pt.x, pt.y)
    if (h !== hover.value) {
      hover.value = h
      draw()
    }
    return
  }
  pointers.set(e.pointerId, pt)
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()] as [{ x: number, y: number }, { x: number, y: number }]
    const d = Math.hypot(a.x - b.x, a.y - b.y)
    if (pinch) zoomAt(d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2)
    pinch = d
    moved += 10
    return
  }
  if (!last) return
  moved += Math.abs(pt.x - last.x) + Math.abs(pt.y - last.y)
  tx += pt.x - last.x
  ty += pt.y - last.y
  last = pt
  draw()
}

function onUp(e: PointerEvent) {
  const pt = local(e)
  pointers.delete(e.pointerId)
  pinch = null
  if (pointers.size) {
    last = [...pointers.values()][0] ?? null
    return
  }
  if (moved < 6) {
    const id = roomAt(pt.x, pt.y)
    emit('select', id === props.selected ? null : id)
  }
  last = null
}

function onLeave() {
  if (hover.value) {
    hover.value = null
    draw()
  }
}

function onWheel(e: WheelEvent) {
  e.preventDefault()
  const pt = local(e)
  zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, pt.x, pt.y)
}

defineExpose({
  zoomIn: () => zoomAt(1.3, cssW / 2, cssH / 2),
  zoomOut: () => zoomAt(1 / 1.3, cssW / 2, cssH / 2),
  fit,
})

let ro: ResizeObserver | null = null
onMounted(() => {
  buildPaths()
  ro = new ResizeObserver(resize)
  if (wrap.value) ro.observe(wrap.value)
  resize()
  document.fonts?.ready.then(draw)
})
onBeforeUnmount(() => ro?.disconnect())

watch(() => [props.selected, props.showDims, props.showMep, props.showFurniture, props.units, colorMode.value], draw)
</script>

<template>
  <div ref="wrap" class="relative w-full h-full select-none">
    <canvas
      ref="canvas"
      class="block touch-none"
      :class="hover ? 'cursor-pointer' : 'cursor-grab'"
      role="img"
      :aria-label="`Flat 06 typical floor plan, dimensions in ${units === 'mm' ? 'millimetres' : 'feet and inches'}. Click a room to select it.`"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @pointerleave="onLeave"
      @wheel="onWheel"
    />
  </div>
</template>
