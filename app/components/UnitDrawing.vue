<script setup lang="ts">
// A carpenter drawing drawn live from the unit's data (see ~/types/drawing), one view at a time.
// Drag to pan, wheel or pinch to zoom at the cursor, double-click to dive in. Hover a part to see what it is,
// click it to select it (it lights up in every view). With `measure` on, click two points to measure
// between them; points snap to board edges. `flat` draws the whole view to fit its width, for print.
import type { DrawingDim, DrawingModel, DrawingPart, DrawingPrim, DrawingTone, DrawingUnits, DrawingView } from '~/types/drawing'

const props = withDefaults(defineProps<{
  model: DrawingModel
  view: string
  open?: boolean // doors and shutters off
  showDims?: boolean
  units?: DrawingUnits
  selected?: string | null
  measure?: boolean
  flat?: boolean
  tip?: (id: string) => { title: string, sub?: string } | null
  insets?: { top: number, right: number, bottom: number, left: number } // px kept clear of the fitted view (overlaid toolbars)
}>(), { insets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }), open: false, showDims: true, units: 'both', selected: null, measure: false, flat: false, tip: undefined })

const emit = defineEmits<{ select: [id: string | null] }>()

const v = computed<DrawingView>(() => props.model.views.find(x => x.id === props.view) ?? props.model.views[0]!)
const colorMode = useColorMode()
const dark = computed(() => !props.flat && colorMode.value === 'dark')

// ---------------------------------------------------------------- units
const FRAC = ['', '¼', '½', '¾']
function ftIn(mm: number, step = 2) {
  let q = Math.round(mm / 25.4 * step) / step
  const neg = q < 0
  q = Math.abs(q)
  const ft = Math.floor(q / 12)
  const inch = q - ft * 12
  let whole = Math.floor(inch + 1e-9)
  let fr = Math.round((inch - whole) * 4)
  if (fr === 4) {
    whole += 1
    fr = 0
  }
  const s = whole || fr ? `${whole || ''}${FRAC[fr]}"` : '0"'
  return (neg ? '-' : '') + (ft ? `${ft}'${s}` : s)
}
function fmt(mm: number) {
  const r = Math.round(Math.abs(mm))
  if (props.units === 'mm') return `${r}`
  if (props.units === 'ftin') return ftIn(r)
  return `${ftIn(r)} (${r})`
}

// ---------------------------------------------------------------- colours
const pal = computed(() => dark.value
  ? {
      bg: '#171717', ink: '#d6d0c8', grey: '#a3a3a3', red: '#f87171', gap: '#94a3b8', brass: '#d4b25e', light: '#c9a55a', onDark: '#f4ead9',
      wood: '#6f5539', wood2: '#80603f', wood3: '#5b4430', back: '#352d25', plinth: '#2a2119', stone: '#67645f', glass: '#2c3a44', flute: '#43586a',
      lightFill: '#7a6528', gapFill: '#1e2631', hatch: '#262626', hatchLine: '#3f3f3f', jali: '#3d3429', brassFill: '#c9a04a', metal: '#8a8a8a', spot: '#ffd34d', niche: '#3a2a1c',
      sel: '#4ade80', selFill: 'rgba(74,222,128,.28)', hot: 'rgba(250,250,250,.16)', measure: '#38bdf8',
    }
  : {
      bg: '#ffffff', ink: '#3b2f24', grey: '#6b6b6b', red: '#c8322d', gap: '#58697d', brass: '#8a6a20', light: '#c9a55a', onDark: '#f4ead9',
      wood: '#e2c9a6', wood2: '#c9a47a', wood3: '#b88a5c', back: '#f3e9da', plinth: '#8a6a4a', stone: '#e8e6e1', glass: '#e3edf3', flute: '#b9cad6',
      lightFill: '#fde7a6', gapFill: '#eef1f4', hatch: '#e4e1dc', hatchLine: '#a9a49c', jali: '#f7f3ec', brassFill: '#c9a04a', metal: '#8a8a8a', spot: '#ffd34d', niche: '#8a6646',
      sel: '#16a34a', selFill: 'rgba(22,163,74,.22)', hot: 'rgba(23,23,23,.08)', measure: '#0284c7',
    })

const uid = useId()
const fillOf = (f?: string) => {
  const p = pal.value
  switch (f) {
    case undefined: case 'wood': return p.wood
    case 'none': return 'none'
    case 'wood2': return p.wood2
    case 'wood3': return p.wood3
    case 'back': return p.back
    case 'plinth': return p.plinth
    case 'stone': return p.stone
    case 'glass': return p.glass
    case 'fluted': return `url(#${uid}-flute)`
    case 'light': return p.lightFill
    case 'gap': return p.gapFill
    case 'hatch': return `url(#${uid}-hatch)`
    case 'jali': return p.jali
    case 'brass': return p.brassFill
    case 'metal': return p.metal
    case 'spot': return p.spot
    case 'niche': return p.niche
    default: return p.wood
  }
}
const toneOf = (t?: DrawingTone) => {
  const p = pal.value
  switch (t) {
    case undefined: case 'ink': return p.ink
    case 'none': return 'none'
    case 'grey': return p.grey
    case 'red': return p.red
    case 'gap': return p.gap
    case 'brass': return p.brass
    case 'light': return p.light
    case 'onDark': return p.onDark
    default: return p.ink
  }
}

// ---------------------------------------------------------------- geometry → svg (svg y grows down)
const Y = (y: number) => (v.value.yDown ? y : -y)
const shown = (w?: string) => !w || !v.value.hasFronts || (w === 'open') === props.open

interface El { tag: string, attrs: Record<string, string | number>, text?: string }
function el(p: DrawingPrim, over?: { fill?: string, stroke?: string, sw?: number }): El | null {
  if (!shown(p.when)) return null
  if (p.t === 'text') {
    const x = p.x
    const y = Y(p.y)
    return {
      tag: 'text',
      text: p.text,
      attrs: {
        'x': x,
        'y': y,
        'font-size': p.size ?? 40,
        'text-anchor': p.anchor ?? 'middle',
        'font-weight': p.weight ?? 400,
        'fill': toneOf(p.tone),
        ...(p.rotate ? { transform: `rotate(${p.rotate} ${x} ${y})` } : {}),
      },
    }
  }
  const base: Record<string, string | number> = {
    'fill': over?.fill ?? fillOf(p.fill),
    'stroke': over?.stroke ?? toneOf(p.stroke),
    'stroke-width': over?.sw ?? p.sw ?? 1.2,
    'vector-effect': 'non-scaling-stroke',
    ...(p.dash && !over ? { 'stroke-dasharray': '5 4' } : {}),
  }
  switch (p.t) {
    case 'rect': return { tag: 'rect', attrs: { ...base, x: p.x, y: v.value.yDown ? p.y : -(p.y + p.h), width: p.w, height: p.h } }
    case 'line': return { tag: 'line', attrs: { ...base, fill: 'none', x1: p.x1, y1: Y(p.y1), x2: p.x2, y2: Y(p.y2) } }
    case 'circle': return { tag: 'circle', attrs: { ...base, cx: p.x, cy: Y(p.y), r: p.r } }
    case 'poly': return { tag: 'polygon', attrs: { ...base, points: p.pts.map(([x, y]) => `${x},${Y(y)}`).join(' ') } }
    case 'arc': return { tag: 'path', attrs: { ...base, fill: 'none', d: `M${p.x1},${Y(p.y1)} A${p.r},${p.r} 0 0 ${p.sweep} ${p.x2},${Y(p.y2)}` } }
  }
}

const decor = computed(() => v.value.decor.map(p => el(p)).filter(Boolean) as El[])
const partVisible = (pt: DrawingPart) => !(v.value.hasFronts && props.open && pt.group === 'fronts')
const parts = computed(() => props.model.parts
  .filter(pt => pt.views[v.value.id] && partVisible(pt))
  .map(pt => ({ id: pt.id, els: pt.views[v.value.id]!.map(p => el(p)).filter(Boolean) as El[] }))
  .filter(pt => pt.els.length))

// the selected / hovered part, drawn again on top as a tinted overlay
const hot = ref<string | null>(null)
function overlay(id: string | null, fill: string, stroke: string, sw: number) {
  if (!id) return []
  const pt = props.model.parts.find(p => p.id === id)
  if (!pt?.views[v.value.id] || !partVisible(pt)) return []
  return pt.views[v.value.id]!.filter(p => p.t === 'rect' || p.t === 'circle' || p.t === 'poly')
    .map(p => el(p, { fill, stroke, sw })).filter(Boolean) as El[]
}
const selEls = computed(() => overlay(props.selected, pal.value.selFill, pal.value.sel, 2))
const hotEls = computed(() => (hot.value && hot.value !== props.selected ? overlay(hot.value, pal.value.hot, pal.value.ink, 1.6) : []))

// ---------------------------------------------------------------- dimensions and the height ladder
interface DimDraw { lines: string, arrows: string, ext: string, label: string, tx: number, ty: number, rot?: string, size: number, anchor: string }
const ARROW = 30
function dimDraw(d: DrawingDim): DimDraw | null {
  if (!shown(d.when)) return null
  const label = `${d.pre ?? ''}${fmt(d.b - d.a)}${d.post ?? ''}`
  const size = d.size ?? 40
  const after = d.side === 'after'
  const lo = Math.min(d.a, d.b)
  const hi = Math.max(d.a, d.b)
  if (d.dir === 'h') {
    const y = Y(d.at)
    const ext = d.ext === undefined ? '' : [lo, hi].map(x => `M${x},${Y(d.ext!)} L${x},${y + (Y(d.ext!) < y ? 20 : -20)}`).join(' ')
    const aw = Math.min(ARROW, (hi - lo) / 2.2)
    const arrows = `M${lo},${y} l${aw},${-aw * 0.3} l0,${aw * 0.6} z M${hi},${y} l${-aw},${-aw * 0.3} l0,${aw * 0.6} z`
    return { lines: `M${lo},${y} L${hi},${y}`, arrows, ext, label, tx: (lo + hi) / 2, ty: after ? y + size + 8 : y - 12, size, anchor: 'middle' }
  }
  const ya = Y(lo)
  const yb = Y(hi)
  const x = d.at
  const ext = d.ext === undefined ? '' : [ya, yb].map(yy => `M${d.ext},${yy} L${x + (d.ext! < x ? 20 : -20)},${yy}`).join(' ')
  const len = Math.abs(yb - ya)
  const aw = Math.min(ARROW, len / 2.2)
  const s = Math.sign(yb - ya) || 1
  const arrows = `M${x},${ya} l${-aw * 0.3},${s * aw} l${aw * 0.6},0 z M${x},${yb} l${-aw * 0.3},${-s * aw} l${aw * 0.6},0 z`
  const tx = after ? x + 12 + size * 0.8 : x - 12
  const ty = (ya + yb) / 2
  return { lines: `M${x},${ya} L${x},${yb}`, arrows, ext, label, tx, ty, rot: `rotate(-90 ${tx} ${ty})`, size, anchor: 'middle' }
}
const dims = computed(() => (props.showDims ? v.value.dims.map(dimDraw).filter(Boolean) as DimDraw[] : []))

const ladder = computed(() => {
  const L = v.value.ladder
  if (!L || !props.showDims) return null
  const marks = L.marks.filter(m => shown(m.when)).map(m => ({ ...m, y: Y(m.mm) })).sort((a, b) => a.y - b.y)
  const SIZE = 40
  const GAP = SIZE * 1.3
  let last = -Infinity
  const out = marks.map((m) => {
    const ly = Math.max(m.y, last + GAP)
    last = ly
    return { ...m, ly, text: m.mm ? `${m.label}  ${fmt(m.mm)}` : m.label }
  })
  // if spreading pushed the bottom labels past the floor, shift the whole stack up to end on it
  const over = out.length ? out[out.length - 1]!.ly - out[out.length - 1]!.y : 0
  if (over > 0) {
    let next = Infinity
    for (let i = out.length - 1; i >= 0; i--) {
      out[i]!.ly = Math.min(out[i]!.y, next - GAP)
      next = out[i]!.ly
    }
  }
  return { x: L.x, top: marks[0]?.y ?? 0, bottom: marks[marks.length - 1]?.y ?? 0, marks: out, size: SIZE }
})

// ---------------------------------------------------------------- view box: pan and zoom
const root = ref<HTMLElement | null>(null)
const svg = ref<SVGSVGElement | null>(null)
const host = ref({ w: 0, h: 0 })
const cam = ref({ cx: 0, cy: 0, k: 1 })
const fitK = ref(1)
const fitted = ref(true)
const anim = ref(false)

const frameSvg = computed(() => {
  const f = v.value.frame
  const ya = Y(f.y0)
  const yb = Y(f.y1)
  return { x: f.x0, y: Math.min(ya, yb), w: f.x1 - f.x0, h: Math.abs(yb - ya) }
})
const viewBox = computed(() => {
  if (props.flat || !host.value.w) {
    const f = frameSvg.value
    return `${f.x} ${f.y} ${f.w} ${f.h}`
  }
  const { cx, cy, k } = cam.value
  const w = host.value.w / k
  const h = host.value.h / k
  return `${cx - w / 2} ${cy - h / 2} ${w} ${h}`
})

function fit() {
  const f = frameSvg.value
  if (!host.value.w || !host.value.h) return
  const { top, right, bottom, left } = props.insets
  const w = Math.max(120, host.value.w - left - right)
  const h = Math.max(120, host.value.h - top - bottom)
  const k = Math.min(w / f.w, h / f.h) * 0.97
  fitK.value = k
  cam.value = { cx: f.x + f.w / 2 - (left - right) / 2 / k, cy: f.y + f.h / 2 - (top - bottom) / 2 / k, k }
  fitted.value = true
}
function zoomAt(px: number, py: number, factor: number) {
  const { cx, cy, k } = cam.value
  const nk = Math.min(fitK.value * 14, Math.max(fitK.value * 0.6, k * factor))
  // keep the point under (px, py) fixed
  const wx = cx + (px - host.value.w / 2) / k
  const wy = cy + (py - host.value.h / 2) / k
  cam.value = { k: nk, cx: wx - (px - host.value.w / 2) / nk, cy: wy - (py - host.value.h / 2) / nk }
  fitted.value = false
}
function animate(fn: () => void) {
  anim.value = true
  const from = { ...cam.value }
  fn()
  const to = { ...cam.value }
  cam.value = from
  const t0 = performance.now()
  const step = (t: number) => {
    const u = Math.min(1, (t - t0) / 260)
    const e = 1 - (1 - u) ** 3
    cam.value = { cx: from.cx + (to.cx - from.cx) * e, cy: from.cy + (to.cy - from.cy) * e, k: from.k * (to.k / from.k) ** e }
    if (u < 1) requestAnimationFrame(step)
    else anim.value = false
  }
  requestAnimationFrame(step)
}
const zoomIn = () => animate(() => zoomAt(host.value.w / 2, host.value.h / 2, 1.5))
const zoomOut = () => animate(() => zoomAt(host.value.w / 2, host.value.h / 2, 1 / 1.5))
const refit = () => animate(fit)

// client px → drawing mm
function toModel(e: { clientX: number, clientY: number }) {
  const m = svg.value?.getScreenCTM()
  if (!m || !svg.value) return null
  const pt = svg.value.createSVGPoint()
  pt.x = e.clientX
  pt.y = e.clientY
  const p = pt.matrixTransform(m.inverse())
  return { x: p.x, y: v.value.yDown ? p.y : -p.y }
}

const pointers = new Map<number, { x: number, y: number }>()
let pinch: { d: number, cx: number, cy: number } | null = null
let moved = 0
function local(e: { clientX: number, clientY: number }) {
  const r = root.value!.getBoundingClientRect()
  return { x: e.clientX - r.left, y: e.clientY - r.top }
}
function onDown(e: PointerEvent) {
  if (props.flat) return
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pointers.size === 1) moved = 0
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()] as [{ x: number, y: number }, { x: number, y: number }]
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }
  }
}
function onMove(e: PointerEvent) {
  if (props.flat) return
  if (props.measure && !(mA.value && mB.value)) mHover.value = snap(toModel(e))
  const prev = pointers.get(e.pointerId)
  if (!prev) return
  const dx = e.clientX - prev.x
  const dy = e.clientY - prev.y
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pointers.size === 1) {
    moved += Math.abs(dx) + Math.abs(dy)
    if (moved > 4) {
      ;(root.value as Element).setPointerCapture?.(e.pointerId)
      hot.value = null
      cam.value = { ...cam.value, cx: cam.value.cx - dx / cam.value.k, cy: cam.value.cy - dy / cam.value.k }
      fitted.value = false
    }
  }
  else if (pointers.size === 2 && pinch) {
    moved = 99
    const [a, b] = [...pointers.values()] as [{ x: number, y: number }, { x: number, y: number }]
    const d = Math.hypot(a.x - b.x, a.y - b.y)
    const cx = (a.x + b.x) / 2
    const cy = (a.y + b.y) / 2
    const p = local({ clientX: cx, clientY: cy })
    if (d > 0) zoomAt(p.x, p.y, d / pinch.d)
    cam.value = { ...cam.value, cx: cam.value.cx - (cx - pinch.cx) / cam.value.k, cy: cam.value.cy - (cy - pinch.cy) / cam.value.k }
    pinch = { d, cx, cy }
  }
}
function onUp(e: PointerEvent) {
  pointers.delete(e.pointerId)
  if (pointers.size < 2) pinch = null
}
function onWheel(e: WheelEvent) {
  if (props.flat) return
  e.preventDefault()
  const p = local(e)
  if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX) * 0.5) zoomAt(p.x, p.y, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)))
  else cam.value = { ...cam.value, cx: cam.value.cx + e.deltaX / cam.value.k }
}
function onDbl(e: MouseEvent) {
  if (props.flat || props.measure) return
  const p = local(e)
  if (cam.value.k < fitK.value * 2.2) animate(() => zoomAt(p.x, p.y, (fitK.value * 2.6) / cam.value.k))
  else refit()
}

// ---------------------------------------------------------------- selection and the hover tip
const tipAt = ref<{ x: number, y: number } | null>(null)
const tipText = computed(() => (hot.value && props.tip ? props.tip(hot.value) : null))
function onPartEnter(id: string, e: PointerEvent) {
  if (props.flat || pointers.size || e.pointerType === 'touch') return
  hot.value = id
  tipAt.value = local(e)
}
function onPartMove(e: PointerEvent) {
  if (hot.value) tipAt.value = local(e)
}
function onPartLeave(id: string) {
  if (hot.value === id) hot.value = null
}
function onClick(e: MouseEvent, id: string | null) {
  if (props.flat || moved > 4) return
  if (props.measure) {
    measureClick(e)
    return
  }
  emit('select', id === props.selected ? null : id)
}

// ---------------------------------------------------------------- measuring
type Pt = { x: number, y: number }
const mA = ref<Pt | null>(null)
const mB = ref<Pt | null>(null)
const mHover = ref<Pt | null>(null)
const edges = computed(() => {
  const xs = new Set<number>()
  const ys = new Set<number>()
  const add = (p: DrawingPrim) => {
    if (p.t === 'rect' && shown(p.when)) {
      xs.add(p.x)
      xs.add(p.x + p.w)
      ys.add(p.y)
      ys.add(p.y + p.h)
    }
    else if (p.t === 'line' && shown(p.when)) {
      xs.add(p.x1)
      xs.add(p.x2)
      ys.add(p.y1)
      ys.add(p.y2)
    }
  }
  v.value.decor.forEach(add)
  props.model.parts.filter(partVisible).forEach(pt => pt.views[v.value.id]?.forEach(add))
  return { xs: [...xs], ys: [...ys] }
})
function snap(p: Pt | null): Pt | null {
  if (!p) return null
  const r = 9 / cam.value.k
  const near = (vals: number[], q: number) => {
    let best = q
    let bd = r
    for (const s of vals) {
      const d = Math.abs(s - q)
      if (d < bd) {
        bd = d
        best = s
      }
    }
    return best
  }
  return { x: near(edges.value.xs, p.x), y: near(edges.value.ys, p.y) }
}
function measureClick(e: MouseEvent) {
  const p = snap(toModel(e))
  if (!p) return
  if (!mA.value || mB.value) {
    mA.value = p
    mB.value = null
    mHover.value = p
  }
  else mB.value = p
}
function clearMeasure() {
  mA.value = null
  mB.value = null
  mHover.value = null
}
// measurements run along the dominant axis, the way a tape would
const mLine = computed(() => {
  const a = mA.value
  const b = mB.value ?? mHover.value
  if (!a || !b) return null
  const horiz = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y)
  const len = horiz ? b.x - a.x : b.y - a.y
  const end = horiz ? { x: b.x, y: a.y } : { x: a.x, y: b.y }
  const k = cam.value.k
  const fs = 15 / k
  const label = fmt(len)
  const mx = (a.x + end.x) / 2
  const my = (Y(a.y) + Y(end.y)) / 2
  return {
    x1: a.x, y1: Y(a.y), x2: end.x, y2: Y(end.y), b: { x: b.x, y: Y(b.y) },
    label, fs, done: !!mB.value, horiz, len: Math.abs(len),
    tx: horiz ? mx : mx + 10 / k, ty: horiz ? my - 10 / k : my,
    pad: { w: (label.length * 0.6 + 1) * fs, h: fs * 1.5 },
  }
})
watch(() => props.measure, (on) => {
  if (!on) clearMeasure()
})
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') clearMeasure()
}

// ---------------------------------------------------------------- lifecycle
let ro: ResizeObserver | null = null
onMounted(() => {
  if (props.flat) return
  ro = new ResizeObserver(() => {
    const r = root.value!.getBoundingClientRect()
    host.value = { w: r.width, h: r.height }
    if (fitted.value) fit()
  })
  ro.observe(root.value!)
  root.value!.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  ro?.disconnect()
  root.value?.removeEventListener('wheel', onWheel)
  window.removeEventListener('keydown', onKey)
})
watch(() => props.view, () => {
  clearMeasure()
  hot.value = null
  fit()
})

defineExpose({ zoomIn, zoomOut, fit: refit, clearMeasure, measured: computed(() => (mB.value ? mLine.value?.len ?? null : null)) })
</script>

<template>
  <div
    ref="root"
    class="relative overflow-hidden select-none"
    :class="flat ? 'w-full' : ['h-full w-full touch-none', measure ? 'cursor-crosshair' : hot ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing']"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
    @dblclick="onDbl"
  >
    <svg
      ref="svg"
      :viewBox="viewBox"
      :class="flat ? 'block w-full h-auto' : 'absolute inset-0 h-full w-full'"
      :style="{ background: pal.bg }"
      font-family="Figtree, 'Helvetica Neue', Arial, sans-serif"
      role="img"
      :aria-label="`${v.title}. ${v.caption}`"
      @click="onClick($event, null)"
    >
      <defs>
        <pattern :id="`${uid}-hatch`" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="28" height="28" :fill="pal.hatch" />
          <line x1="0" y1="0" x2="0" y2="28" :stroke="pal.hatchLine" stroke-width="3" />
        </pattern>
        <pattern :id="`${uid}-flute`" width="16" height="40" patternUnits="userSpaceOnUse">
          <rect width="16" height="40" :fill="pal.glass" />
          <line x1="0.5" y1="0" x2="0.5" y2="40" :stroke="pal.flute" stroke-width="2.5" />
        </pattern>
      </defs>

      <g pointer-events="none">
        <component :is="e.tag" v-for="(e, i) in decor.filter(d => d.tag !== 'text')" :key="`d${i}`" v-bind="e.attrs" />
      </g>

      <g
        v-for="pt in parts"
        :key="pt.id"
        :data-part="pt.id"
        @pointerenter="onPartEnter(pt.id, $event)"
        @pointermove="onPartMove"
        @pointerleave="onPartLeave(pt.id)"
        @click.stop="onClick($event, pt.id)"
      >
        <component :is="e.tag" v-for="(e, i) in pt.els" :key="i" v-bind="e.attrs">
          {{ e.text }}
        </component>
      </g>

      <g pointer-events="none">
        <component :is="e.tag" v-for="(e, i) in hotEls" :key="`h${i}`" v-bind="e.attrs" />
        <component :is="e.tag" v-for="(e, i) in selEls" :key="`s${i}`" v-bind="e.attrs" />
        <text v-for="(e, i) in decor.filter(d => d.tag === 'text')" :key="`t${i}`" v-bind="e.attrs">{{ e.text }}</text>
      </g>

      <!-- dimensions -->
      <g v-if="dims.length" pointer-events="none" :fill="pal.red" :stroke="pal.red">
        <g v-for="(d, i) in dims" :key="`m${i}`">
          <path v-if="d.ext" :d="d.ext" fill="none" stroke-width="0.8" vector-effect="non-scaling-stroke" />
          <path :d="d.lines" fill="none" stroke-width="1.2" vector-effect="non-scaling-stroke" />
          <path :d="d.arrows" stroke="none" />
          <text
            :x="d.tx"
            :y="d.ty"
            :font-size="d.size"
            :text-anchor="d.anchor"
            :transform="d.rot"
            font-weight="600"
            stroke="none"
            paint-order="stroke"
            :style="{ stroke: pal.bg, strokeWidth: 8, strokeLinejoin: 'round' }"
          >{{ d.label }}</text>
        </g>
      </g>

      <!-- height ladder -->
      <g v-if="ladder" pointer-events="none" :stroke="pal.red" :fill="pal.red">
        <line :x1="ladder.x" :y1="ladder.top" :x2="ladder.x" :y2="ladder.bottom" stroke-width="1.4" vector-effect="non-scaling-stroke" />
        <g v-for="(m, i) in ladder.marks" :key="`l${i}`">
          <line :x1="ladder.x - 22" :y1="m.y" :x2="ladder.x + 22" :y2="m.y" stroke-width="1.8" vector-effect="non-scaling-stroke" />
          <line v-if="Math.abs(m.ly - m.y) > 1" :x1="ladder.x + 22" :y1="m.y" :x2="ladder.x + 45" :y2="m.ly - 12" stroke-width="0.8" vector-effect="non-scaling-stroke" />
          <text :x="ladder.x + 52" :y="m.ly + 14" :font-size="ladder.size" font-weight="600" stroke="none">{{ m.text }}</text>
        </g>
      </g>

      <!-- tape measure -->
      <g v-if="measure && mLine" pointer-events="none" :stroke="pal.measure" :fill="pal.measure">
        <line v-if="!mLine.done" :x1="mLine.x2" :y1="mLine.y2" :x2="mLine.b.x" :y2="mLine.b.y" stroke-width="1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke" />
        <line :x1="mLine.x1" :y1="mLine.y1" :x2="mLine.x2" :y2="mLine.y2" stroke-width="2" vector-effect="non-scaling-stroke" />
        <circle :cx="mLine.x1" :cy="mLine.y1" :r="4 / cam.k" stroke="none" />
        <circle :cx="mLine.x2" :cy="mLine.y2" :r="4 / cam.k" stroke="none" />
        <rect
          :x="mLine.horiz ? mLine.tx - mLine.pad.w / 2 : mLine.tx - mLine.fs * 0.3"
          :y="mLine.horiz ? mLine.ty - mLine.fs * 1.15 : mLine.ty - mLine.fs * 0.85"
          :width="mLine.pad.w"
          :height="mLine.pad.h"
          :rx="mLine.fs * 0.35"
          stroke="none"
        />
        <text
          :x="mLine.horiz ? mLine.tx : mLine.tx - mLine.fs * 0.3 + mLine.pad.w / 2"
          :y="mLine.horiz ? mLine.ty - mLine.fs * 0.15 : mLine.ty + mLine.fs * 0.35"
          :font-size="mLine.fs"
          text-anchor="middle"
          font-weight="700"
          fill="#fff"
          stroke="none"
        >{{ mLine.label }}</text>
      </g>
      <circle v-if="measure && !mA && mHover" :cx="mHover.x" :cy="Y(mHover.y)" :r="4 / cam.k" :fill="pal.measure" />
    </svg>

    <div
      v-if="!flat && tipText && tipAt && !measure"
      class="pointer-events-none absolute z-30 max-w-64 rounded-lg bg-inverted text-inverted px-2.5 py-1.5 text-xs shadow-lg"
      :style="{ left: `${Math.min(tipAt.x + 14, host.w - 260)}px`, top: `${tipAt.y + 16}px` }"
    >
      <p class="font-semibold">
        {{ tipText.title }}
      </p>
      <p v-if="tipText.sub" class="opacity-80 tabular-num">
        {{ tipText.sub }}
      </p>
    </div>
  </div>
</template>
