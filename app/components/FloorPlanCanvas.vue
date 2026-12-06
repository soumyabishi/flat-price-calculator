<script setup lang="ts">
// Canvas renderer for the Flat 06 typical floor plan.
// Plan units: 1 unit = 10 mm, origin top-left, x → east, y → south.

import type { PlanAc, PlanData, PlanWater, PlanElecPoint, PlanFire, PlanFirefighting, PlanText } from '~/types/floor-plan'

const props = withDefaults(defineProps<{
  plan: PlanData
  selected?: string | null
  showDims?: boolean
  showFurniture?: boolean
  showContext?: boolean
  showComm?: boolean
  showElec?: boolean
  showFire?: boolean
  showFf?: boolean
  showAc?: boolean
  showWater?: boolean
  showLabels?: boolean
  units?: 'ftin' | 'mm'
}>(), { selected: null, showDims: true, showFurniture: false, showContext: true, showComm: false, showElec: false, showFire: false, showFf: false, showAc: false, showWater: false, showLabels: true, units: 'ftin' })

const emit = defineEmits<{ select: [id: string | null] }>()

const wrap = ref<HTMLDivElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const hover = ref<string | null>(null)
const tip = ref<{ x: number, y: number, title: string, sub: string, rows: { label: string, color: string }[] } | null>(null)
// hovered / tapped electrical point and the points it's wired to (board ↔ lights & fans)
let elecHot: PlanElecPoint | null = null
let elecLinked: PlanElecPoint[] = []
const colorMode = useColorMode()

const PAD = 24
let s = 1
let tx = 0
let ty = 0
let fitScale = 1
let cssW = 0
let cssH = 0
let paths: { openings: Path2D, dims: Path2D, furn: Path2D, furnFill: Path2D, ctxWalls: Path2D, ctxLines: Path2D, ctxFills: Path2D } | null = null

// mm → feet-and-inches, rounded to the nearest ½"
function ftIn(mmText: string) {
  const half = Math.round(Number(mmText) / 25.4 * 2)
  const ft = Math.floor(half / 24)
  const rest = half - ft * 24
  const inch = `${Math.floor(rest / 2)}${rest % 2 ? '½' : ''}"`
  return ft ? `${ft}'${inch}` : inch
}


function palette() {
  const dark = colorMode.value === 'dark'
  return dark
    ? { bg: '#171717', wall: '#737373', wallEdge: '#a3a3a3', line: '#d4d4d4', thin: '#737373', dim: '#a3a3a3', dimText: '#d4d4d4', label: '#fafafa', sub: '#d4d4d4', furn: '#525252', ctxWall: '#404040', ctxLine: '#525252', ctxText: '#8a8a8a', hover: 'rgba(250,250,250,.07)', sel: 'rgba(74,222,128,.16)', selEdge: '#4ade80', grid: 'rgba(255,255,255,.05)', gridMajor: 'rgba(255,255,255,.1)' }
    : { bg: '#ffffff', wall: '#b5b5b5', wallEdge: '#6b6b6b', line: '#262626', thin: '#a3a3a3', dim: '#737373', dimText: '#404040', label: '#171717', sub: '#404040', furn: '#c4c4c4', ctxWall: '#dcdcdc', ctxLine: '#b0b0b0', ctxText: '#8a8a8a', hover: 'rgba(23,23,23,.05)', sel: 'rgba(22,163,74,.14)', selEdge: '#16a34a', grid: 'rgba(0,0,0,.05)', gridMajor: 'rgba(0,0,0,.1)' }
}

function buildPaths() {
  paths = {
    openings: new Path2D(props.plan.openings),
    dims: new Path2D(props.plan.dims),
    furn: new Path2D(props.plan.furniture),
    furnFill: new Path2D(props.plan.furnitureFill),
    ctxWalls: new Path2D(props.plan.context?.walls ?? ''),
    ctxLines: new Path2D(props.plan.context?.lines ?? ''),
    ctxFills: new Path2D(props.plan.context?.fills ?? ''),
  }
}

function fit() {
  if (!cssW || !cssH) return
  // the flat alone, or the flat plus what's drawn around it
  const [bx0, by0, bx1, by1] = props.showContext && props.plan.context ? props.plan.context.bounds : [0, 0, 0, 0]
  const x0 = Math.min(0, bx0), y0 = Math.min(0, by0)
  const W = Math.max(props.plan.width, bx1) - x0
  const H = Math.max(props.plan.height, by1) - y0
  const pad = cssW < 640 ? 8 : PAD // phones: every pixel of width goes to the plan
  fitScale = Math.min((cssW - pad * 2) / W, (cssH - pad * 2) / H)
  s = fitScale
  tx = (cssW - W * s) / 2 - x0 * s
  ty = (cssH - H * s) / 2 - y0 * s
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
  ctx.font = `${weight} ${t.s * scale}px ${FONT}`
  ctx.textBaseline = 'alphabetic'
  t.t.split('\n').forEach((line, i) => ctx.fillText(line, 0, i * t.s * 1.15))
  ctx.restore()
}


// ---- label placement: keep room names and dimension figures from overlapping ----
type Box = [number, number, number, number] // x0, y0, x1, y1 in plan units
const FONT = 'Figtree, system-ui, sans-serif'
const LABEL_SCALE = 0.78
const DIM_SCALE = 0.72

function isName(t: string) {
  return /[A-Z]{3}/.test(t) && !/WIDE$/.test(t)
}

function textBox(ctx: CanvasRenderingContext2D, t: PlanText, weight: number, scale: number): Box {
  const fs = t.s * scale
  ctx.font = `${weight} ${fs}px ${FONT}`
  const lines = t.t.split('\n')
  const w = Math.max(...lines.map(l => ctx.measureText(l).width))
  const asc = fs * 0.76
  const desc = fs * 0.22 + (lines.length - 1) * t.s * 1.15
  const pad = fs * 0.12
  if (t.d === -1) return [t.x - asc - pad, t.y - w - pad, t.x + desc + pad, t.y + pad]
  if (t.d === 1) return [t.x - desc - pad, t.y - pad, t.x + asc + pad, t.y + w + pad]
  return [t.x - pad, t.y - asc - pad, t.x + w + pad, t.y + desc + pad]
}

function overlap(a: Box, b: Box) {
  const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0])
  const h = Math.min(a[3], b[3]) - Math.max(a[1], b[1])
  return w > 0 && h > 0 ? w * h : 0
}

const shift = (b: Box, dx: number, dy: number): Box => [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy]

let layoutKey = ''
let placed: { labels: PlanText[], dims: PlanText[] } = { labels: [], dims: [] }

function layout(ctx: CanvasRenderingContext2D) {
  const key = props.units + '|' + props.showDims + '|' + props.showLabels
  if (key === layoutKey) return placed
  // the source drawing repeats some figures on top of each other: keep one of each
  const uniq = props.plan.dimTexts.filter((t, i, all) => all.findIndex(o => o.t === t.t && Math.abs(o.x - t.x) < 3 && Math.abs(o.y - t.y) < 3) === i)
  const dims = uniq.map(t => (props.units === 'mm' ? { ...t } : { ...t, t: ftIn(t.t) }))
  const dimBoxes = props.showDims ? dims.map(t => textBox(ctx, t, 500, DIM_SCALE)) : []

  // 1. room name with its size underneath, centred in the room; nudged only if a dimension figure is in the way
  const src = props.plan.labels.flatMap(t => t.t.split('\n').map(line => ({ ...t, t: line })))
  const groups = new Map<string, PlanText[]>()
  const loose: PlanText[] = []
  for (const t of src) {
    const r = props.plan.rooms.find(({ rect: [x = 0, y = 0, w = 0, h = 0] }) => t.x >= x && t.x <= x + w && t.y >= y && t.y <= y + h)
    if (r) groups.set(r.id, [...(groups.get(r.id) ?? []), t])
    else loose.push({ ...t })
  }
  const labels: PlanText[] = [...loose]
  const labelBoxes: Box[] = loose.map(t => textBox(ctx, t, isName(t.t) ? 700 : 500, LABEL_SCALE))
  for (const [id, lines] of groups) {
    const room = props.plan.rooms.find(r => r.id === id)!
    const [rx = 0, ry = 0, rw = 0, rh = 0] = room.rect
    const [cx, cy] = room.center ?? [rx + rw / 2, ry + rh / 2]
    lines.sort((a, b) => Number(isName(b.t)) - Number(isName(a.t)))
    // stack the lines centred on (cx, cy)
    const metrics = lines.map((t) => {
      const fs = t.s * LABEL_SCALE
      ctx.font = `${isName(t.t) ? 700 : 500} ${fs}px ${FONT}`
      return { w: ctx.measureText(t.t).width, fs }
    })
    const gap = 0.45
    const total = metrics.reduce((sum, m, i) => sum + m.fs * (i ? 1 + gap : 1), 0)
    let base = cy - total / 2
    const stacked = lines.map((t, i) => {
      base += metrics[i]!.fs * (i ? 1 + gap : 1)
      return { ...t, d: 0, x: cx - metrics[i]!.w / 2, y: base - metrics[i]!.fs * 0.12 }
    })
    const boxes = stacked.map(t => textBox(ctx, t, isName(t.t) ? 700 : 500, LABEL_SCALE))
    let best = { dx: 0, dy: 0, score: Infinity }
    if (props.showDims) {
      const block: Box = [Math.min(...boxes.map(b => b[0])), Math.min(...boxes.map(b => b[1])), Math.max(...boxes.map(b => b[2])), Math.max(...boxes.map(b => b[3]))]
      for (let dy = -160; dy <= 160; dy += 4) {
        for (let dx = -160; dx <= 160; dx += 4) {
          const b = shift(block, dx, dy)
          if (b[0] < rx + 4 || b[2] > rx + rw - 4 || b[1] < ry + 4 || b[3] > ry + rh - 4) continue
          let hit = 0
          for (const d of dimBoxes) hit += overlap(b, d)
          const score = hit * 1000 + Math.hypot(dx, dy)
          if (score < best.score) best = { dx, dy, score }
        }
      }
    }
    if (!isFinite(best.score)) best = { dx: 0, dy: 0, score: 0 }
    stacked.forEach((t, j) => {
      t.x += best.dx
      t.y += best.dy
      labels.push(t)
      labelBoxes.push(shift(boxes[j]!, best.dx, best.dy))
    })
  }

  // 2. slide any dimension figure that still collides along its own dimension line
  if (props.showDims) {
    const taken: Box[] = props.showLabels ? [...labelBoxes] : [] // hidden names don't push the figures around
    dims.forEach((t, i) => {
      const b0 = dimBoxes[i]!
      const along = (k: number): [number, number] => (t.d ? [0, k] : [k, 0])
      let pick: [number, number] = [0, 0]
      let bestHit = taken.reduce((s, o) => s + overlap(b0, o), 0)
      if (bestHit > 0) {
        for (let n = 2; n <= 70; n += 2) {
          for (const k of [n, -n]) {
            const [dx, dy] = along(k)
            const hit = taken.reduce((s, o) => s + overlap(shift(b0, dx, dy), o), 0)
            if (hit < bestHit) {
              bestHit = hit
              pick = [dx, dy]
            }
          }
          if (bestHit === 0) break
        }
      }
      t.x += pick[0]
      t.y += pick[1]
      taken.push(shift(b0, pick[0], pick[1]))
    })
  }

  layoutKey = key
  placed = { labels, dims }
  return placed
}

function draw() {
  const c = canvas.value
  if (!c || !paths) return
  const ctx = c.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  const p = palette()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  const lay = layout(ctx)
  const px = 1 / s // one screen pixel in plan units

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = p.bg
  ctx.fillRect(0, 0, cssW, cssH)
  ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  // 1 m drafting grid (plan unit = 10 mm), lined up with the flat's inner wall faces; pans and zooms with the plan
  {
    const M = 100
    const [ox, oy] = [122.5, 32.5] // inner corner of Bedroom 2
    const perM = M * s // screen px per metre
    const minorA = Math.min(1, Math.max(0, (perM - 8) / 12)) // 1 m lines fade out when zoomed far out
    const x0 = -tx / s, y0 = -ty / s, x1 = (cssW - tx) / s, y1 = (cssH - ty) / s
    const i0 = Math.floor((x0 - ox) / M), i1 = Math.ceil((x1 - ox) / M)
    const j0 = Math.floor((y0 - oy) / M), j1 = Math.ceil((y1 - oy) / M)
    const minor = new Path2D(), major = new Path2D()
    for (let i = i0; i <= i1; i++) {
      const x = ox + i * M
      ;(i % 5 ? minor : major).moveTo(x, y0)
      ;(i % 5 ? minor : major).lineTo(x, y1)
    }
    for (let j = j0; j <= j1; j++) {
      const y = oy + j * M
      ;(j % 5 ? minor : major).moveTo(x0, y)
      ;(j % 5 ? minor : major).lineTo(x1, y)
    }
    ctx.lineWidth = px
    ctx.lineCap = 'butt'
    if (minorA > 0) {
      ctx.globalAlpha = minorA
      ctx.strokeStyle = p.grid
      ctx.stroke(minor)
      ctx.globalAlpha = 1
    }
    ctx.strokeStyle = p.gridMajor
    ctx.stroke(major)
    ctx.lineCap = 'round'
    // rooms stay clean: the grid only shows around the flat
    ctx.fillStyle = p.bg
    for (const r of props.plan.rooms) {
      const [x, y, w, h] = r.rect as [number, number, number, number]
      ctx.fillRect(x, y, w, h)
    }
  }

  // surroundings: corridor, lift/stair core, lobbies, neighbouring flats — muted, under the flat
  if (props.showContext && props.plan.context) {
    ctx.fillStyle = p.ctxWall
    ctx.fill(paths.ctxWalls)
    ctx.strokeStyle = p.ctxLine
    ctx.lineWidth = Math.max(0.8 * px, 0.5)
    ctx.stroke(paths.ctxLines)
    ctx.fillStyle = p.ctxLine
    ctx.fill(paths.ctxFills)
    for (const t of props.plan.context.texts) text(ctx, t, p.ctxText, 600, 0.82)
  }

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
    for (const [x1, y1, x2, y2] of props.plan.ticks as [number, number, number, number][]) {
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
    }
    ctx.lineWidth = 1.4 * px
    ctx.stroke()
    for (const t of lay.dims) text(ctx, t, p.dimText, 500, DIM_SCALE)
  }

  // room names + sizes
  if (props.showLabels) for (const t of lay.labels) {
    const name = isName(t.t)
    text(ctx, t, name ? p.label : p.sub, name ? 700 : 500, LABEL_SCALE)
  }
  for (const t of props.plan.misc) {
    if (!t.box) {
      text(ctx, t, p.sub, 500, 0.7)
      continue
    }
    // framed tag (the area box): centre the text in its frame
    const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = t.box
    const fs = (y1 - y0) * 0.5
    ctx.save()
    ctx.font = `600 ${fs}px ${FONT}`
    ctx.fillStyle = p.sub
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(t.t, (x0 + x1) / 2, (y0 + y1) / 2 + fs * 0.04)
    ctx.restore()
  }

  // phone, TV, internet and intercom: conduit routes, junction box, outlets
  if (props.showComm && props.plan.comm) drawComm(ctx, px, p)

  // lights, fans, switchboards, sockets
  if (props.showElec && props.plan.elec) drawElec(ctx, px, p)

  // fire alarm detectors and the gas line
  if (props.showFire && props.plan.fire) drawFire(ctx, px, p)

  // plumbing fixtures and shafts
  if (props.showWater && props.plan.water) drawWater(ctx, px, p)

  // split ACs, geysers and their conduits
  if (props.showAc && props.plan.ac) drawAc(ctx, px, p)

  // sprinklers and their mains
  if (props.showFf && props.plan.firefighting) drawFf(ctx, px, p)
}

// draw a 24 × 24 even-odd icon path centred on (x, y) at `size` plan units
const glyphCache = new Map<string, Path2D>()
function glyph(ctx: CanvasRenderingContext2D, d: string, x: number, y: number, size: number, color: string) {
  let path = glyphCache.get(d)
  if (!path) glyphCache.set(d, (path = new Path2D(d)))
  ctx.save()
  ctx.translate(x - size / 2, y - size / 2)
  ctx.scale(size / 24, size / 24)
  ctx.strokeStyle = color
  ctx.lineWidth = COMM_ICON_STROKE
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke(path)
  ctx.restore()
}

type FirePoint = PlanFire['points'][number]
// on-screen radius of a fire/gas symbol, in plan units: detectors a little bigger than the fittings on the pipe
const fireR = (px: number, f: FirePoint) => FIRE_KINDS[f.k].group === 'alarm'
  ? Math.min(Math.max(15, 12 * px), 20 * px)
  : Math.min(Math.max(9, 9 * px), 15 * px)
// wall-mounted symbols sit in the room with their back on the wall
function fireCentre(f: FirePoint, px: number) {
  if (!f.side) return { x: f.x, y: f.y }
  const [nx, ny] = INTO[f.side]
  const r = fireR(px, f)
  return { x: f.x + nx * r, y: f.y + ny * r }
}
let fireHot: FirePoint | null = null

function drawFire(ctx: CanvasRenderingContext2D, px: number, p: ReturnType<typeof palette>) {
  const fr = props.plan.fire!
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const poly = (pts: number[][]) => {
    ctx.beginPath()
    pts.forEach(([x = 0, y = 0], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.stroke()
  }
  // fire alarm cable: dotted, as on the drawing
  ctx.strokeStyle = FIRE_CABLE_COLOR + '30'
  ctx.lineWidth = Math.max(6 * px, 5)
  for (const c of fr.cable) poly(c)
  ctx.strokeStyle = FIRE_CABLE_COLOR
  ctx.setLineDash([0.1, 5 * px])
  ctx.lineWidth = 2.6 * px
  for (const c of fr.cable) poly(c)
  ctx.setLineDash([])
  // gas pipe: solid yellow with a dark core, so it reads as a pipe, not a cable
  ctx.strokeStyle = p.bg
  ctx.lineWidth = Math.max(7 * px, 5)
  poly(fr.gas)
  ctx.strokeStyle = GAS_PIPE_COLOR
  ctx.lineWidth = Math.max(5 * px, 3.5)
  poly(fr.gas)
  ctx.strokeStyle = '#713f12'
  ctx.lineWidth = Math.max(1.2 * px, 0.8)
  ctx.setLineDash([8 * px, 6 * px])
  poly(fr.gas)
  ctx.setLineDash([])

  // symbols: gas fittings first, detectors on top
  const order = [...fr.points].sort((a, b) => (FIRE_KINDS[a.k].group === 'alarm' ? 1 : 0) - (FIRE_KINDS[b.k].group === 'alarm' ? 1 : 0))
  for (const f of order) {
    const k = FIRE_KINDS[f.k]
    const r = fireR(px, f)
    const { x, y } = fireCentre(f, px)
    if (f === fireHot) {
      ctx.beginPath()
      ctx.arc(x, y, r * 1.55, 0, Math.PI * 2)
      ctx.fillStyle = k.color + '40'
      ctx.fill()
    }
    ctx.beginPath()
    if (f.k === 'smoke' || f.k === 'heat') ctx.arc(x, y, r, 0, Math.PI * 2)
    else ctx.roundRect(x - r, y - r, 2 * r, 2 * r, r * 0.35)
    ctx.fillStyle = k.color
    ctx.fill()
    ctx.lineWidth = 2 * px
    ctx.strokeStyle = p.bg
    ctx.stroke()
    glyph(ctx, FIRE_ICON[f.k], x, y, r * 1.3, '#fff')
  }
  ctx.restore()
}

function fireAt(cx: number, cy: number) {
  if (!props.showFire || !props.plan.fire) return null
  const x = (cx - tx) / s
  const y = (cy - ty) / s
  const px = 1 / s
  let best: { f: FirePoint, d: number } | null = null
  for (const f of props.plan.fire.points) {
    const c = fireCentre(f, px)
    const d = Math.hypot(c.x - x, c.y - y)
    if (d < Math.max(fireR(px, f) * 1.3, 10 * px) && (!best || d < best.d)) best = { f, d }
  }
  return best?.f ?? null
}

function fireTip(f: FirePoint | null, cx: number, cy: number) {
  if (f !== fireHot) {
    fireHot = f
    draw()
  }
  if (!f) return
  const k = FIRE_KINDS[f.k]
  tip.value = { x: cx, y: cy, title: `${k.label} · ${roomName(f.room)}`, sub: f.note || k.hint, rows: [] }
}

type FfPoint = PlanFirefighting['points'][number]
const ffR = (px: number) => Math.min(Math.max(14, 12 * px), 19 * px)
function ffCentre(f: FfPoint, px: number) {
  if (!f.side) return { x: f.x, y: f.y }
  const [nx, ny] = INTO[f.side]
  return { x: f.x + nx * ffR(px), y: f.y + ny * ffR(px) }
}
let ffHot: FfPoint | null = null

function drawFf(ctx: CanvasRenderingContext2D, px: number, p: ReturnType<typeof palette>) {
  const ff = props.plan.firefighting!
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const poly = (pts: number[][]) => {
    ctx.beginPath()
    pts.forEach(([x = 0, y = 0], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.stroke()
  }
  // mains: solid red, thicker for the bigger pipe sizes; branches to each sprinkler thinner
  const branches = ff.points.filter(f => f.from).map(f => [f.from!, [f.x, f.y]])
  const width = (d: number) => Math.max((d / 10) * 1.5 * px, d / 12)
  ctx.strokeStyle = p.bg
  for (const pp of ff.pipes) {
    ctx.lineWidth = width(pp.d) + 3 * px
    poly(pp.pts)
  }
  ctx.lineWidth = width(15) + 3 * px
  for (const b of branches) poly(b)
  ctx.strokeStyle = FF_PIPE_COLOR
  for (const pp of ff.pipes) {
    ctx.lineWidth = width(pp.d)
    poly(pp.pts)
  }
  ctx.lineWidth = width(15)
  for (const b of branches) poly(b)
  // pipe size tags, once per run, at the middle of its longest segment
  const fs = Math.min(Math.max(9 * px, 7), 12 * px)
  ctx.font = `700 ${fs}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const pp of ff.pipes) {
    let best = { len: 0, x: 0, y: 0 }
    for (let i = 1; i < pp.pts.length; i++) {
      const [ax = 0, ay = 0] = pp.pts[i - 1]!
      const [bx = 0, by = 0] = pp.pts[i]!
      const len = Math.hypot(bx - ax, by - ay)
      if (len > best.len) best = { len, x: (ax + bx) / 2, y: (ay + by) / 2 }
    }
    const label = `${pp.d} mm`
    const tw = ctx.measureText(label).width + fs * 0.9
    ctx.beginPath()
    ctx.roundRect(best.x - tw / 2, best.y - fs * 0.75, tw, fs * 1.5, fs * 0.4)
    ctx.fillStyle = p.bg
    ctx.fill()
    ctx.lineWidth = 1.2 * px
    ctx.strokeStyle = FF_PIPE_COLOR
    ctx.stroke()
    ctx.fillStyle = FF_PIPE_COLOR
    ctx.fillText(label, best.x, best.y + fs * 0.05)
  }
  // symbols
  const r = ffR(px)
  for (const f of ff.points) {
    const k = FF_KINDS[f.k]
    const { x, y } = ffCentre(f, px)
    if (f === ffHot) {
      ctx.beginPath()
      ctx.arc(x, y, r * 1.55, 0, Math.PI * 2)
      ctx.fillStyle = k.color + '40'
      ctx.fill()
    }
    ctx.beginPath()
    ctx.roundRect(x - r, y - r, 2 * r, 2 * r, r * 0.35)
    ctx.fillStyle = k.color
    ctx.fill()
    ctx.lineWidth = 2 * px
    ctx.strokeStyle = f.k === 'ext-co2' ? FF_PIPE_COLOR : p.bg
    ctx.stroke()
    glyph(ctx, FF_ICON[f.k], x, y, r * 1.3, '#fff')
  }
  ctx.restore()
}

function ffAt(cx: number, cy: number) {
  if (!props.showFf || !props.plan.firefighting) return null
  const x = (cx - tx) / s
  const y = (cy - ty) / s
  const px = 1 / s
  let best: { f: FfPoint, d: number } | null = null
  for (const f of props.plan.firefighting.points) {
    const c = ffCentre(f, px)
    const d = Math.hypot(c.x - x, c.y - y)
    if (d < Math.max(ffR(px) * 1.3, 10 * px) && (!best || d < best.d)) best = { f, d }
  }
  return best?.f ?? null
}

function ffTip(f: FfPoint | null, cx: number, cy: number) {
  if (f !== ffHot) {
    ffHot = f
    draw()
  }
  if (!f) return
  const k = FF_KINDS[f.k]
  tip.value = { x: cx, y: cy, title: `${k.label} · ${roomName(f.room)}`, sub: f.note || k.hint, rows: [] }
}

type AcPoint = PlanAc['points'][number]
const acR = (px: number) => Math.min(Math.max(14, 12 * px), 19 * px)
// AC and geyser switches use the light-switch plate, coloured like their AC / geyser
const isAcSwitch = (a: AcPoint) => a.k === 'acsw' || a.k === 'gsw'
const acSize = (px: number, a: AcPoint) => (isAcSwitch(a) ? elecR(px, 'switch') * 0.55 : acR(px))
function acCentre(a: AcPoint, px: number) {
  if (!a.side) return { x: a.x, y: a.y }
  const [nx, ny] = INTO[a.side]
  return { x: a.x + nx * acSize(px, a), y: a.y + ny * acSize(px, a) }
}
let acHot: AcPoint | null = null
// a geyser and its switch, or an AC and its switch, share a point number
const AC_PAIR: Partial<Record<AcPoint['k'], AcPoint['k']>> = { geyser: 'gsw', gsw: 'geyser', ac: 'acsw', acsw: 'ac' }
const acPartner = (a: AcPoint) => props.plan.ac?.points.find(o => o.pt === a.pt && o.k === AC_PAIR[a.k]) ?? null

function drawAc(ctx: CanvasRenderingContext2D, px: number, p: ReturnType<typeof palette>) {
  const ac = props.plan.ac!
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const poly = (pts: number[][]) => {
    ctx.beginPath()
    pts.forEach(([x = 0, y = 0], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.stroke()
  }
  // conduits from the DB: dashed, like the drawing
  ctx.strokeStyle = AC_CONDUIT_COLOR + '30'
  ctx.lineWidth = Math.max(6 * px, 5)
  for (const c of ac.conduits) poly(c)
  ctx.strokeStyle = AC_CONDUIT_COLOR
  ctx.lineWidth = 1.8 * px
  ctx.setLineDash([7 * px, 4 * px])
  for (const c of ac.conduits) poly(c)
  ctx.setLineDash([])

  const r = acR(px)
  const partner = acHot ? acPartner(acHot) : null
  if (acHot && partner) {
    const a = acCentre(acHot, px)
    const b = acCentre(partner, px)
    ctx.strokeStyle = AC_KINDS[acHot.k].color
    ctx.lineWidth = 2 * px
    ctx.setLineDash([5 * px, 4 * px])
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
    ctx.setLineDash([])
  }
  const fs = Math.min(Math.max(11 * px, 9), 14 * px)
  for (const a of ac.points) {
    const k = AC_KINDS[a.k]
    const sw = isAcSwitch(a)
    // switches keep the light-switch shape but take their appliance's colour
    const col = k.color
    const { x, y } = acCentre(a, px)
    const rr = acSize(px, a)
    if (a === acHot || a === partner) {
      ctx.beginPath()
      ctx.arc(x, y, Math.max(rr, r) * 1.55, 0, Math.PI * 2)
      ctx.fillStyle = col + '40'
      ctx.fill()
    }
    if (sw) drawOnWall(ctx, { k: 'switch', x: a.x, y: a.y, side: a.side, room: a.room } as PlanElecPoint, elecR(px, 'switch'), col, px, p)
    else {
      ctx.beginPath()
      ctx.roundRect(x - r, y - r, 2 * r, 2 * r, r * 0.35)
      ctx.fillStyle = col
      ctx.fill()
      ctx.lineWidth = 2 * px
      ctx.strokeStyle = p.bg
      ctx.stroke()
      glyph(ctx, AC_ICON[a.k], x, y, r * 1.3, '#fff')
    }
    // point number on the room side of the symbol (below it when free-standing), so it never runs into a neighbour
    const [nx, ny] = a.side ? INTO[a.side] : [0, 1]
    ctx.font = `800 ${fs}px ${FONT}`
    ctx.textBaseline = 'middle'
    ctx.textAlign = nx > 0 ? 'left' : nx < 0 ? 'right' : 'center'
    const gap = rr + 3 * px + (ny ? fs * 0.6 : 0)
    const lx = x + nx * gap
    const ly = y + ny * gap
    ctx.lineWidth = 3 * px
    ctx.strokeStyle = p.bg
    ctx.strokeText(a.pt, lx, ly)
    ctx.fillStyle = col
    ctx.fillText(a.pt, lx, ly)
  }
  ctx.restore()
}

function acAt(cx: number, cy: number) {
  if (!props.showAc || !props.plan.ac) return null
  const x = (cx - tx) / s
  const y = (cy - ty) / s
  const px = 1 / s
  let best: { a: AcPoint, d: number } | null = null
  for (const a of props.plan.ac.points) {
    const c = acCentre(a, px)
    const d = Math.hypot(c.x - x, c.y - y)
    if (d < Math.max(acSize(px, a) * 1.3, 10 * px) && (!best || d < best.d)) best = { a, d }
  }
  return best?.a ?? null
}

function acTip(a: AcPoint | null, cx: number, cy: number) {
  if (a !== acHot) {
    acHot = a
    draw()
  }
  if (!a) return
  const k = AC_KINDS[a.k]
  const partner = acPartner(a)
  const where = (o: AcPoint) => `${roomName(o.room)}${o.side ? ', ' + WALL_NAME[o.side] + ' wall' : ''}`
  const rows = partner
    ? [{ label: `${AC_KINDS[partner.k].label}: ${where(partner)}`, color: AC_KINDS[partner.k].color }]
    : []
  tip.value = { x: cx, y: cy, title: `${k.label} ${a.pt} · ${roomName(a.room)}`, sub: a.note || k.hint, rows }
}

type WaterPoint = PlanWater['points'][number]
// fixtures sit close together in the toilets, so they're a little smaller than the other layers' symbols
const waterR = (px: number) => Math.min(Math.max(11, 10 * px), 17 * px)
let waterHot: WaterPoint | null = null

function drawWater(ctx: CanvasRenderingContext2D, px: number, p: ReturnType<typeof palette>) {
  const r = waterR(px)
  ctx.save()
  for (const w of props.plan.water!.points) {
    const k = WATER_KINDS[w.k]
    if (w === waterHot) {
      ctx.beginPath()
      ctx.arc(w.x, w.y, r * 1.55, 0, Math.PI * 2)
      ctx.fillStyle = k.color + '40'
      ctx.fill()
    }
    ctx.beginPath()
    if (w.k === 'ft') ctx.arc(w.x, w.y, r, 0, Math.PI * 2)
    else ctx.roundRect(w.x - r, w.y - r, 2 * r, 2 * r, r * 0.35)
    ctx.fillStyle = k.color
    ctx.fill()
    ctx.lineWidth = 2 * px
    ctx.strokeStyle = p.bg
    ctx.stroke()
    glyph(ctx, WATER_ICON[w.k], w.x, w.y, r * 1.3, '#fff')
  }
  ctx.restore()
}

function waterAt(cx: number, cy: number) {
  if (!props.showWater || !props.plan.water) return null
  const x = (cx - tx) / s
  const y = (cy - ty) / s
  const px = 1 / s
  let best: { w: WaterPoint, d: number } | null = null
  for (const w of props.plan.water.points) {
    const d = Math.hypot(w.x - x, w.y - y)
    if (d < Math.max(waterR(px) * 1.2, 9 * px) && (!best || d < best.d)) best = { w, d }
  }
  return best?.w ?? null
}

function waterTip(w: WaterPoint | null, cx: number, cy: number) {
  if (w !== waterHot) {
    waterHot = w
    draw()
  }
  if (!w) return
  const k = WATER_KINDS[w.k]
  tip.value = { x: cx, y: cy, title: `${k.label} · ${roomName(w.room)}`, sub: w.note || k.hint, rows: [] }
}

// hover / tap: electrical symbols first, then fire & gas, sprinklers, ACs, plumbing
function pointTip(cx: number, cy: number) {
  const e = elecAt(cx, cy)
  elecTip(e, cx, cy)
  const f = e ? null : fireAt(cx, cy)
  fireTip(f, cx, cy)
  const g = e || f ? null : ffAt(cx, cy)
  ffTip(g, cx, cy)
  const a = e || f || g ? null : acAt(cx, cy)
  acTip(a, cx, cy)
  waterTip(e || f || g || a ? null : waterAt(cx, cy), cx, cy)
}

function drawComm(ctx: CanvasRenderingContext2D, px: number, p: ReturnType<typeof palette>) {
  const cm = props.plan.comm!
  const poly = (pts: number[][]) => {
    ctx.beginPath()
    pts.forEach(([x = 0, y = 0], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.stroke()
  }
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  // incoming cable from the building riser: dotted
  ctx.strokeStyle = p.sub
  ctx.lineWidth = 1.5 * px
  ctx.setLineDash([1.5 * px, 4 * px])
  poly(cm.incoming)
  // conduits: soft wide band + dashed centre line, so they read as "pipe runs" at any zoom
  ctx.setLineDash([])
  ctx.strokeStyle = COMM_ROUTE_COLOR + '33'
  ctx.lineWidth = Math.max(7 * px, 6)
  for (const r of cm.routes) poly(r.pts)
  ctx.strokeStyle = COMM_ROUTE_COLOR
  ctx.lineWidth = 1.6 * px
  ctx.setLineDash([6 * px, 4 * px])
  for (const r of cm.routes) poly(r.pts)
  ctx.setLineDash([])

  // outlets: coloured badges with a short code. Outlets sharing a plate sit ~250 mm apart, so when zoomed out
  // spread each pair along its own axis until the badges just touch instead of overlapping.
  const r = Math.min(Math.max(14, 12 * px), 22 * px)
  const placed: { o: (typeof cm.outlets)[number], x: number, y: number }[] = []
  const groups: (typeof cm.outlets)[] = []
  for (const o of cm.outlets) {
    const g = groups.find(g => Math.hypot(g[0]!.x - o.x, g[0]!.y - o.y) < 40)
    if (g) g.push(o)
    else groups.push([o])
  }
  for (const g of groups) {
    const cx = g.reduce((s, o) => s + o.x, 0) / g.length
    const cy = g.reduce((s, o) => s + o.y, 0) / g.length
    const a = g.length > 1 ? Math.atan2(g[1]!.y - g[0]!.y, g[1]!.x - g[0]!.x) : 0
    const gap = g.length > 1 ? Math.max(Math.hypot(g[1]!.x - g[0]!.x, g[1]!.y - g[0]!.y), 2 * r + 2 * px) : 0
    g.forEach((o, i) => {
      const t = (i - (g.length - 1) / 2) * gap
      // wall-mounted: push the tile into the room so its back edge sits on the wall face
      const [nx, ny] = o.side ? INTO[o.side] : [0, 0]
      placed.push({ o, x: cx + Math.cos(a) * t + nx * r, y: cy + Math.sin(a) * t + ny * r })
    })
  }
  // outlets: coloured tile with a white picture of what plugs in there (TV, network port, phone, intercom)
  for (const { o, x, y } of placed) {
    ctx.beginPath()
    ctx.roundRect(x - r, y - r, 2 * r, 2 * r, r * 0.35)
    ctx.fillStyle = COMM_KINDS[o.k].color
    ctx.fill()
    ctx.lineWidth = 2 * px
    ctx.strokeStyle = p.bg
    ctx.stroke()
    glyph(ctx, COMM_ICON[o.k], x, y, r * 1.3, '#fff')
  }

  // junction box, drawn last so no outlet covers it: the main panel every outlet runs from — dark, ringed, glyph + tag always shown
  const js = Math.min(Math.max(48, 32 * px), 60 * px)
  const [jnx, jny] = cm.junctionSide ? INTO[cm.junctionSide] : [0, 0]
  const jx = (cm.junction[0] ?? 0) + jnx * js / 2
  const jy = (cm.junction[1] ?? 0) + jny * js / 2
  ctx.beginPath()
  ctx.arc(jx, jy, js * 0.95, 0, Math.PI * 2)
  ctx.fillStyle = COMM_ROUTE_COLOR + '30'
  ctx.fill()
  ctx.beginPath()
  ctx.roundRect(jx - js / 2, jy - js / 2, js, js, js * 0.18)
  ctx.fillStyle = COMM_JUNCTION_FILL
  ctx.fill()
  ctx.lineWidth = Math.max(js * 0.08, 2 * px)
  ctx.strokeStyle = COMM_ROUTE_COLOR
  ctx.stroke()
  glyph(ctx, COMM_ICON.junction, jx, jy, js * 0.66, '#fff')
  {
    const fs = Math.min(Math.max(10 * px, js * 0.3), 13 * px)
    ctx.font = `800 ${fs}px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const label = 'JUNCTION BOX'
    const tw = ctx.measureText(label).width + fs * 1.1
    const ty = jy + js / 2 + 3 * px + fs * 0.8
    ctx.beginPath()
    ctx.roundRect(jx - tw / 2, ty - fs * 0.8, tw, fs * 1.6, fs * 0.45)
    ctx.fillStyle = COMM_ROUTE_COLOR
    ctx.fill()
    ctx.lineWidth = 1.5 * px
    ctx.strokeStyle = p.bg
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.fillText(label, jx, ty + fs * 0.05)
  }
  ctx.restore()
}

// on-screen size of an electrical symbol, in plan units: fixed in pixels, but never smaller than `min` units
// ceiling fan as drawn on the electrical layout, in plan units (≈ 1.1 m sweep): ringed hub + three outlined blades
const FAN = { tip: 57, root: 13, width: 9, hub: 10, hubIn: 6, angles: [-18, 102, 222].map(d => (d * Math.PI) / 180) }
// drawn true to size, but never smaller than ~16 px tip-to-centre on screen
const fanScale = (px: number) => Math.max(1, (16 * px) / FAN.tip)

const elecR = (px: number, k: PlanElecPoint['k']) => {
  if (k === 'fan') return (FAN.tip * fanScale(px)) / 1.3
  // the MCB board is the one thing you must find in a hurry: about twice a switch, never small
  if (k === 'db') return Math.min(Math.max(24, 11 * px), 34 * px)
  const big = k === 'switch' || k === 'exhaust' || k === 'power'
  // a real-world size (≈ 180 / 140 mm) so symbols grow as you zoom in, kept between a
  // readable minimum and a cap on screen so they neither vanish on phones nor balloon close up
  const units = big ? 18 : 14
  const [lo, hi] = big ? [8, 30] : [6.5, 26]
  return Math.min(Math.max(units, lo * px), hi * px)
}

function drawElec(ctx: CanvasRenderingContext2D, px: number, p: ReturnType<typeof palette>) {
  const pts = props.plan.elec!.points
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const halo = (w = 2) => {
    ctx.lineWidth = w * px
    ctx.strokeStyle = p.bg
    ctx.stroke()
  }
  // tube lights first, drawn as a batten fitting along the drawn length (≈ 1.2 m):
  // amber housing with end caps, a glowing white tube inside, light spilling into the room
  for (const e of pts) {
    if (e.k !== 'tube') continue
    const t = Math.min(Math.max(9, 7 * px), 14 * px) // housing depth
    const len = Math.hypot(e.x2! - e.x1!, e.y2! - e.y1!)
    const col = elecColor('tube')
    const ang = Math.atan2(e.y2! - e.y1!, e.x2! - e.x1!)
    // local frame: x along the tube, +y into the room (wall at y = 0); flip y if the room is on the other side
    const [nx, ny] = e.side ? INTO[e.side] : [0, 1]
    const into = -Math.sin(ang) * nx + Math.cos(ang) * ny < 0 ? -1 : 1
    ctx.save()
    ctx.translate(e.x1!, e.y1!)
    ctx.rotate(ang)
    ctx.scale(1, into)
    const y0 = e.side ? 0 : -t / 2
    // glow
    const g = ctx.createLinearGradient(0, y0 + t, 0, y0 + t * 3.2)
    g.addColorStop(0, col + '55')
    g.addColorStop(1, col + '00')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(t * 0.4, y0 + t)
    ctx.lineTo(len - t * 0.4, y0 + t)
    ctx.lineTo(len - t * 1.2, y0 + t * 3.2)
    ctx.lineTo(t * 1.2, y0 + t * 3.2)
    ctx.closePath()
    ctx.fill()
    // housing
    ctx.beginPath()
    ctx.roundRect(0, y0, len, t, t * 0.25)
    ctx.fillStyle = col
    ctx.fill()
    ctx.lineWidth = 1.2 * px
    ctx.strokeStyle = p.bg
    ctx.stroke()
    // tube between the end caps
    const cap = Math.max(t * 0.7, len * 0.05)
    ctx.beginPath()
    ctx.roundRect(cap, y0 + t * 0.28, len - 2 * cap, t * 0.44, t * 0.22)
    ctx.fillStyle = '#fffbeb'
    ctx.fill()
    // pins at each end cap
    ctx.fillStyle = '#78350f'
    for (const xx of [cap * 0.45, len - cap * 0.45]) ctx.fillRect(xx - t * 0.06, y0 + t * 0.3, t * 0.12, t * 0.4)
    ctx.restore()
  }
  const twin = twinShift(pts, px)
  for (const e0 of pts) {
    const e = twin.get(e0) ?? e0
    const col = elecColor(e.k)
    const r = elecR(px, e.k)
    const { x, y } = e
    ctx.fillStyle = col
    ctx.strokeStyle = col
    if (e.side && e.k !== 'tube') {
      drawOnWall(ctx, e, r, col, px, p)
      continue
    }
    switch (e.k) {
      case 'tube': break
      case 'ceiling': {
        // bulb with rays
        ctx.beginPath()
        ctx.arc(x, y, r * 0.55, 0, Math.PI * 2)
        ctx.fill()
        halo(1.5)
        ctx.strokeStyle = col
        ctx.lineWidth = 1.6 * px
        ctx.beginPath()
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4
          ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78)
          ctx.lineTo(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15)
        }
        ctx.stroke()
        break
      }
      case 'wall':
      case 'wardrobe': {
        // ring with a dot
        ctx.beginPath()
        ctx.arc(x, y, r * 0.7, 0, Math.PI * 2)
        ctx.fillStyle = p.bg
        ctx.fill()
        ctx.lineWidth = Math.max(2.2 * px, 1.6)
        ctx.strokeStyle = col
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(x, y, r * 0.28, 0, Math.PI * 2)
        ctx.fillStyle = col
        ctx.fill()
        if (e.k === 'wardrobe') {
          ctx.lineWidth = 1.4 * px
          ctx.strokeRect(x - r, y - r, 2 * r, 2 * r)
        }
        break
      }
      case 'mirror':
      case 'foot': {
        // short bar: mirror light over a basin, foot light low on the wall
        const w = r * 1.5
        const h = r * (e.k === 'foot' ? 0.9 : 0.6)
        ctx.beginPath()
        ctx.roundRect(x - w, y - h, 2 * w, 2 * h, h * 0.5)
        ctx.fill()
        halo(1.5)
        if (e.k === 'foot') {
          ctx.fillStyle = '#fff'
          ctx.font = `700 ${h * 1.3}px ${FONT}`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText('FL', x, y + h * 0.05)
        }
        break
      }
      case 'fan': {
        const k = fanScale(px)
        const lw = Math.max(1.8 * k, 1.3 * px)
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(k, k)
        ctx.lineWidth = lw / k
        ctx.strokeStyle = col
        for (const a of FAN.angles) {
          ctx.save()
          ctx.rotate(a)
          ctx.beginPath()
          ctx.roundRect(FAN.root, -FAN.width / 2, FAN.tip - FAN.root, FAN.width, FAN.width * 0.3)
          ctx.fillStyle = col + '2e'
          ctx.fill()
          ctx.stroke()
          ctx.restore()
        }
        ctx.beginPath()
        ctx.arc(0, 0, FAN.hub, 0, Math.PI * 2)
        ctx.fillStyle = p.bg
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(0, 0, FAN.hubIn, 0, Math.PI * 2)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(0, 0, 2, 0, Math.PI * 2)
        ctx.fillStyle = col
        ctx.fill()
        ctx.restore()
        break
      }
      case 'exhaust': {
        // wall exhaust fan: square frame, round cowl, swept blades turning, airflow arrow out
        const S = r * 1.05
        ctx.beginPath()
        ctx.roundRect(x - S, y - S, 2 * S, 2 * S, S * 0.22)
        ctx.fillStyle = p.bg
        ctx.fill()
        ctx.lineWidth = Math.max(S * 0.12, 1.6 * px)
        ctx.strokeStyle = col
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(x, y, S * 0.78, 0, Math.PI * 2)
        ctx.lineWidth = Math.max(S * 0.07, 1 * px)
        ctx.stroke()
        // four swept blades
        ctx.fillStyle = col
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + Math.PI / 4
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(a)
          ctx.beginPath()
          ctx.moveTo(S * 0.12, -S * 0.08)
          ctx.quadraticCurveTo(S * 0.45, -S * 0.42, S * 0.7, -S * 0.12)
          ctx.quadraticCurveTo(S * 0.5, S * 0.02, S * 0.12, S * 0.1)
          ctx.closePath()
          ctx.fill()
          ctx.restore()
        }
        ctx.beginPath()
        ctx.arc(x, y, S * 0.16, 0, Math.PI * 2)
        ctx.fill()
        halo(0.8)
        break
      }
      case 'switch': {
        // switch plate with two rockers
        const w = r * 0.9
        const h = r * 0.7
        ctx.beginPath()
        ctx.roundRect(x - w, y - h, 2 * w, 2 * h, h * 0.35)
        ctx.fillStyle = col
        ctx.fill()
        halo(1.5)
        ctx.fillStyle = '#fff'
        ctx.fillRect(x - w * 0.6, y - h * 0.5, w * 0.45, h)
        ctx.fillRect(x + w * 0.15, y - h * 0.5, w * 0.45, h)
        break
      }
      case 'socket': {
        const S = r * 0.95
        ctx.beginPath()
        ctx.roundRect(x - S, y - S, 2 * S, 2 * S, S * 0.3)
        ctx.fill()
        halo(1.5)
        socketFace(ctx, x, y, S, col)
        break
      }
      case 'db': {
        ctx.beginPath()
        ctx.roundRect(x - r * 0.85, y - r * 0.75, r * 1.7, r * 1.5, r * 0.18)
        ctx.fillStyle = DB_FILL
        ctx.fill()
        ctx.lineWidth = Math.max(r * 0.09, 1.5 * px)
        ctx.stroke()
        dbMarks(ctx, { x, y }, r, col, px, p, r * 0.75)
        break
      }
      case 'bell':
      case 'buzzer': {
        // bell outline: dome + rim + clapper
        const b = r * 0.85
        ctx.beginPath()
        ctx.moveTo(x - b, y + b * 0.55)
        ctx.quadraticCurveTo(x - b * 0.75, y + b * 0.3, x - b * 0.7, y - b * 0.1)
        ctx.arc(x, y - b * 0.1, b * 0.7, Math.PI, 0)
        ctx.quadraticCurveTo(x + b * 0.75, y + b * 0.3, x + b, y + b * 0.55)
        ctx.closePath()
        ctx.fill()
        halo(1.5)
        ctx.beginPath()
        ctx.arc(x, y + b * 0.75, b * 0.2, 0, Math.PI * 2)
        ctx.fillStyle = col
        ctx.fill()
        break
      }
    }
  }
  // hovered point: dashed wires to what it controls / is controlled by, rings on both ends
  if (elecHot && pts.includes(elecHot)) {
    const a = elecCentre(elecHot, px)
    ctx.setLineDash([5 * px, 4 * px])
    for (const l of elecLinked) {
      const b = l.k === 'tube' ? { x: (l.x1! + l.x2!) / 2, y: (l.y1! + l.y2!) / 2 } : elecCentre(l, px)
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.lineWidth = 4 * px
      ctx.strokeStyle = p.bg
      ctx.stroke()
      ctx.lineWidth = 2 * px
      ctx.strokeStyle = elecColor('switch')
      ctx.stroke()
    }
    ctx.setLineDash([])
    for (const l of [elecHot, ...elecLinked]) {
      ctx.beginPath()
      if (l.k === 'tube') {
        // outline the batten itself
        const m = 6 * px
        const x0 = Math.min(l.x1!, l.x2!) - m
        const y0 = Math.min(l.y1!, l.y2!) - m
        ctx.roundRect(x0, y0, Math.abs(l.x2! - l.x1!) + 2 * m, Math.abs(l.y2! - l.y1!) + 2 * m, m)
      }
      else {
        const c = elecCentre(l, px)
        ctx.arc(c.x, c.y, elecR(px, l.k) * (l.k === 'fan' ? 1.3 : 1.05) + 4 * px, 0, Math.PI * 2)
      }
      ctx.lineWidth = 2.5 * px
      ctx.strokeStyle = l === elecHot ? p.label : elecColor('switch')
      ctx.stroke()
    }
  }

  // point numbers (what the drawing calls each light / fan / board) once zoomed in enough to read them
  if (s > 0.85) {
    const fs = Math.min(Math.max(11 * px, 8), 15 * px)
    ctx.font = `700 ${fs}px ${FONT}`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    pts.forEach((e0, i) => {
      if (!e0.pt) return
      // twin sockets share a label: write it once, beside the last of the pair
      if (pts.some((o, j) => j > i && o.pt === e0.pt && o.k === e0.k && Math.hypot(o.x - e0.x, o.y - e0.y) < 40)) return
      const e = twin.get(e0) ?? e0
      const r = elecR(px, e.k) * (e.k === 'fan' ? 1.25 : 1)
      const c = elecCentre(e, px)
      const lx = c.x + r + 2 * px
      ctx.lineWidth = 3 * px
      ctx.strokeStyle = p.bg
      ctx.strokeText(e0.pt, lx, c.y)
      ctx.fillStyle = elecColor(e.k)
      ctx.fillText(e0.pt, lx, c.y)
    })
  }
  ctx.restore()
}

// unit vector pointing from the wall into the room, for an item on the wall on `side`
const INTO = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] } as const
// depth of a power-socket plate out from the wall, in multiples of its half-width
const POWER_D = 3.2
const ROT = { n: 0, s: Math.PI, w: -Math.PI / 2, e: Math.PI / 2 } as const
// how far a wall-mounted glyph reaches into the room, as a multiple of its size
const DEPTH: Partial<Record<PlanElecPoint['k'], number>> = { wall: 1.25, wardrobe: 1.25, switch: 1.1, socket: 1.9, power: 3.0, mirror: 0.6, foot: 0.9, db: 1.5, buzzer: 0.8, bell: 0.8 }

// where a symbol visually sits (wall items bulge into the room from their wall point)
function elecCentre(e: PlanElecPoint, px: number) {
  if (!e.side || e.k === 'tube') return { x: e.x, y: e.y }
  const d = elecR(px, e.k) * (DEPTH[e.k] ?? 1) / 2
  const [nx, ny] = INTO[e.side]
  return { x: e.x + nx * d, y: e.y + ny * d }
}

// wall-mounted item, drawn in a frame where the wall face is y = 0 and the room is +y
function drawOnWall(ctx: CanvasRenderingContext2D, e: PlanElecPoint, r: number, col: string, px: number, p: ReturnType<typeof palette>) {
  const side = e.side!
  ctx.save()
  ctx.translate(e.x, e.y)
  ctx.rotate(ROT[side])
  ctx.fillStyle = col
  ctx.strokeStyle = col
  const halo = (w = 1.5) => {
    ctx.lineWidth = w * px
    ctx.strokeStyle = p.bg
    ctx.stroke()
  }
  let text = ''
  let depth = r
  switch (e.k) {
    case 'wall':
    case 'wardrobe': {
      // bracket from the wall + bulb ring
      const R = r * 0.62
      const cy = r * 1.25 - R
      ctx.lineWidth = Math.max(2.2 * px, 1.6)
      ctx.beginPath()
      ctx.moveTo(-R * 0.8, 0)
      ctx.lineTo(R * 0.8, 0)
      ctx.moveTo(0, 0)
      ctx.lineTo(0, cy - R)
      ctx.stroke()
      // wall light: solid bulb with a white centre; wardrobe light: solid square marked W
      ctx.beginPath()
      if (e.k === 'wardrobe') ctx.roundRect(-R, cy - R, 2 * R, 2 * R, R * 0.25)
      else ctx.arc(0, cy, R, 0, Math.PI * 2)
      ctx.fillStyle = col
      ctx.fill()
      halo(1.2)
      if (e.k === 'wardrobe') text = 'W'
      else {
        ctx.beginPath()
        ctx.arc(0, cy, R * 0.38, 0, Math.PI * 2)
        ctx.fillStyle = '#fff'
        ctx.fill()
      }
      break
    }
    case 'switch': {
      // plate flush with the wall, two rockers
      const w = r * 0.9
      depth = r * 1.1
      ctx.beginPath()
      ctx.roundRect(-w, 0, 2 * w, depth, [0, 0, depth * 0.25, depth * 0.25])
      ctx.fill()
      halo()
      ctx.fillStyle = '#fff'
      ctx.fillRect(-w * 0.6, depth * 0.25, w * 0.45, depth * 0.55)
      ctx.fillRect(w * 0.15, depth * 0.25, w * 0.45, depth * 0.55)
      break
    }
    case 'socket': {
      // square plate standing off the wall; the face is drawn upright below
      const S = r * 0.95
      ctx.beginPath()
      ctx.roundRect(-S, 0, 2 * S, 2 * S, [0, 0, S * 0.3, S * 0.3])
      ctx.fill()
      halo()
      break
    }
    case 'power': {
      // deep 16 A plate: socket face by the wall, rocker switch in front (both drawn upright below)
      const S = r * 0.95
      ctx.beginPath()
      ctx.roundRect(-S, 0, 2 * S, POWER_D * S, [0, 0, S * 0.3, S * 0.3])
      ctx.fill()
      halo()
      break
    }
    case 'db': {
      // dark panel with a yellow edge; the bolt and the tag are drawn upright below
      const w = r * 0.85
      depth = r * 1.5
      ctx.beginPath()
      ctx.roundRect(-w, 0, 2 * w, depth, [0, 0, r * 0.18, r * 0.18])
      ctx.fillStyle = DB_FILL
      ctx.fill()
      ctx.lineWidth = Math.max(r * 0.09, 1.5 * px)
      ctx.strokeStyle = col
      ctx.stroke()
      break
    }
    case 'mirror':
    case 'foot': {
      const w = r * 1.5
      depth = r * (DEPTH[e.k] ?? 1)
      ctx.beginPath()
      ctx.roundRect(-w, 0, 2 * w, depth, [0, 0, depth * 0.4, depth * 0.4])
      ctx.fill()
      halo()
      if (e.k === 'mirror') {
        // light spilling down onto the basin
        ctx.strokeStyle = col
        ctx.lineWidth = Math.max(1.8 * px, 1.2)
        ctx.beginPath()
        for (const a of [-0.45, 0, 0.45]) {
          ctx.moveTo(Math.sin(a) * depth * 1.5, depth * 1.4)
          ctx.lineTo(Math.sin(a) * depth * 2.4, depth * 2.3)
        }
        ctx.stroke()
      }
      else text = 'FL'
      break
    }
    default: {
      // bell / buzzer: bell shape hanging off the wall
      const b = r * 0.8
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(0, b * 0.25)
      ctx.lineWidth = 1.6 * px
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-b * 0.75, b * 1.2)
      ctx.quadraticCurveTo(-b * 0.55, b * 1.0, -b * 0.55, b * 0.75)
      ctx.arc(0, b * 0.75, b * 0.55, Math.PI, 0)
      ctx.quadraticCurveTo(b * 0.55, b * 1.0, b * 0.75, b * 1.2)
      ctx.closePath()
      ctx.fill()
      halo()
    }
  }
  ctx.restore()
  if (e.k === 'socket') {
    const c = elecCentre(e, px)
    socketFace(ctx, c.x, c.y, r * 0.95, col)
  }
  if (e.k === 'power') {
    const S = r * 0.95
    const [nx, ny] = INTO[e.side!]
    socketFace(ctx, e.x + nx * S * 1.05, e.y + ny * S * 1.05, S, col, true)
    // rocker switch marked 16A
    const rx = e.x + nx * S * 2.5
    const ry = e.y + ny * S * 2.5
    ctx.save()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.roundRect(rx - S * 0.8, ry - S * 0.45, S * 1.6, S * 0.9, S * 0.15)
    ctx.fill()
    ctx.fillStyle = col
    ctx.font = `800 ${S * 0.62}px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('16A', rx, ry + S * 0.04)
    ctx.restore()
  }

  if (e.k === 'db') dbMarks(ctx, elecCentre(e, px), r, col, px, p, e.side === 'e' || e.side === 'w' ? r * 0.85 : r * 0.75)
  if (text) {
    // keep lettering upright whatever wall it's on
    const c = elecCentre(e, px)
    const h = Math.min(depth, r * 1.5) * (text === 'W' ? 0.7 : 0.6)
    ctx.save()
    ctx.fillStyle = '#fff'
    ctx.font = `700 ${h}px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, c.x, c.y + h * 0.05)
    ctx.restore()
  }
}

const DB_FILL = '#1c1917'

// lightning bolt on the board + an always-visible "MCB DB" tag under it (halfH: half the board's height on screen)
function dbMarks(ctx: CanvasRenderingContext2D, c: { x: number, y: number }, r: number, col: string, px: number, p: ReturnType<typeof palette>, halfH: number) {
  const b = r * 0.55
  ctx.save()
  ctx.fillStyle = col
  ctx.beginPath()
  const pts = [[0.2, -1], [-0.55, 0.15], [-0.05, 0.15], [-0.2, 1], [0.55, -0.15], [0.05, -0.15]]
  pts.forEach(([u = 0, v = 0], i) => (i ? ctx.lineTo(c.x + u * b, c.y + v * b) : ctx.moveTo(c.x + u * b, c.y + v * b)))
  ctx.closePath()
  ctx.fill()
  const fs = Math.min(Math.max(10 * px, r * 0.42), 13 * px)
  ctx.font = `800 ${fs}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const label = 'MCB DB'
  const tw = ctx.measureText(label).width + fs * 0.9
  const ty = c.y + halfH + 3 * px + fs * 0.75
  ctx.beginPath()
  ctx.roundRect(c.x - tw / 2, ty - fs * 0.75, tw, fs * 1.5, fs * 0.4)
  ctx.fillStyle = col
  ctx.fill()
  ctx.lineWidth = 1.5 * px
  ctx.strokeStyle = p.bg
  ctx.stroke()
  ctx.fillStyle = DB_FILL
  ctx.fillText(label, c.x, ty + fs * 0.05)
  ctx.restore()
}

// Indian 3-pin socket face, always upright: white disc, earth hole on top, two pin holes below
// heavy: the bigger 16 A pattern (fat earth pin, thick pins, a ring round the face)
function socketFace(ctx: CanvasRenderingContext2D, x: number, y: number, S: number, col: string, heavy = false) {
  const k = heavy ? 1.35 : 1
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.arc(x, y, S * 0.72, 0, Math.PI * 2)
  ctx.fill()
  if (heavy) {
    ctx.strokeStyle = col
    ctx.lineWidth = S * 0.07
    ctx.beginPath()
    ctx.arc(x, y, S * 0.58, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = col
  ctx.beginPath()
  ctx.arc(x, y - S * 0.27, S * 0.15 * k, 0, Math.PI * 2)
  ctx.moveTo(x - S * 0.25 + S * 0.12 * k, y + S * 0.2)
  ctx.arc(x - S * 0.25, y + S * 0.2, S * 0.12 * k, 0, Math.PI * 2)
  ctx.moveTo(x + S * 0.25 + S * 0.12 * k, y + S * 0.2)
  ctx.arc(x + S * 0.25, y + S * 0.2, S * 0.12 * k, 0, Math.PI * 2)
  ctx.fill()
}

// twin sockets drawn closer together than their plates are wide (e.g. mixer + oven on one plate):
// spread each pair along its wall so the two plates sit side by side
function twinShift(pts: PlanElecPoint[], px: number) {
  const out = new Map<PlanElecPoint, PlanElecPoint>()
  const cand = pts.filter(e => (e.k === 'power' || e.k === 'socket') && e.side)
  for (let i = 0; i < cand.length; i++) {
    for (let j = i + 1; j < cand.length; j++) {
      const a = cand[i]!, b = cand[j]!
      if (a.side !== b.side || out.has(a) || out.has(b)) continue
      const along = a.side === 'n' || a.side === 's'
      const across = along ? Math.abs(a.y - b.y) : Math.abs(a.x - b.x)
      const d = along ? b.x - a.x : b.y - a.y
      const w = 2 * elecR(px, a.k) * 0.95
      if (across > 1 || Math.abs(d) >= w || Math.abs(d) > 40) continue
      const sh = (w * Math.sign(d || 1) - d) / 2
      out.set(a, along ? { ...a, x: a.x - sh } : { ...a, y: a.y - sh })
      out.set(b, along ? { ...b, x: b.x + sh } : { ...b, y: b.y + sh })
    }
  }
  return out
}

function elecAt(cx: number, cy: number) {
  if (!props.showElec || !props.plan.elec) return null
  const x = (cx - tx) / s
  const y = (cy - ty) / s
  const px = 1 / s
  let best: { e: PlanElecPoint, d: number } | null = null
  for (const e of props.plan.elec.points) {
    const c = elecCentre(e, px)
    let d = Math.hypot(c.x - x, c.y - y)
    if (e.k === 'tube') {
      // distance to the batten segment
      const vx = e.x2! - e.x1!, vy = e.y2! - e.y1!
      const t = Math.max(0, Math.min(1, ((x - e.x1!) * vx + (y - e.y1!) * vy) / (vx * vx + vy * vy)))
      d = Math.hypot(e.x1! + vx * t - x, e.y1! + vy * t - y)
    }
    const hit = Math.max(elecR(px, e.k) * 1.3, 10 * px)
    if (d < hit && (!best || d < best.d)) best = { e, d }
  }
  return best?.e ?? null
}

const roomName = (id: string) => props.plan.rooms.find(r => r.id === id)?.name ?? (id === 'outside' ? 'Outside' : id)
const itemName = (e: PlanElecPoint) => `${ELEC_KINDS[e.k].label}${e.pt ? ' ' + e.pt : ''}`
const boardPlace = (b: PlanElecPoint) => `${roomName(b.room)}${b.side ? ', ' + WALL_NAME[b.side] + ' wall' : ''}`

function elecTip(e: PlanElecPoint | null, cx: number, cy: number) {
  const pts = props.plan.elec?.points ?? []
  const linked = !e ? [] : e.k === 'switch' ? switchedBy(e, pts) : boardsFor(e, pts)
  if (e !== elecHot) {
    elecHot = e
    elecLinked = linked
    draw()
  }
  if (!e) {
    tip.value = null
    return
  }
  const kind = ELEC_KINDS[e.k]
  let title = itemName(e)
  let sub = e.note || kind.hint
  let rows: { label: string, color: string }[] = []
  if (e.k === 'switch') {
    title = `Switchboard · ${boardPlace(e)}`
    // one row per point number (a pair of ceiling lights on one switch is one row)
    const seen = new Set<string>()
    for (const l of linked) {
      if (seen.has(l.pt!)) continue
      seen.add(l.pt!)
      const n = linked.filter(o => o.pt === l.pt).length
      rows.push({ label: `${itemName(l)}${n > 1 ? ` (×${n})` : ''} · ${roomName(l.room)}`, color: elecColor(l.k) })
    }
    sub = rows.length ? 'Controls:' : 'Socket switches only, no lights or fans'
  }
  else if (linked.length) {
    rows = linked.map(b => ({ label: `Switch: board in ${boardPlace(b)}`, color: elecColor('switch') }))
    if (linked.length > 1) sub = (e.note ? e.note + ' · ' : '') + 'two-way: switch from either board'
  }
  tip.value = { x: cx, y: cy, title, sub, rows }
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
    if (e.pointerType === 'mouse') pointTip(pt.x, pt.y)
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
  elecTip(null, 0, 0)
  fireTip(null, 0, 0)
  ffTip(null, 0, 0)
  acTip(null, 0, 0)
  waterTip(null, 0, 0)
  tx += pt.x - last.x
  ty += pt.y - last.y
  last = pt
  draw()
}

let lastTap: { t: number, x: number, y: number } | null = null

function onUp(e: PointerEvent) {
  const pt = local(e)
  pointers.delete(e.pointerId)
  pinch = null
  if (pointers.size) {
    last = [...pointers.values()][0] ?? null
    return
  }
  const touch = e.pointerType !== 'mouse'
  if (moved < (touch ? 12 : 6)) {
    const id = roomAt(pt.x, pt.y)
    // tapping a symbol on a touch screen explains it (mouse users get this on hover)
    if (touch) pointTip(pt.x, pt.y)
    // double-tap zooms in on touch screens and keeps the room selected
    if (touch && lastTap && e.timeStamp - lastTap.t < 300 && Math.hypot(pt.x - lastTap.x, pt.y - lastTap.y) < 30) {
      lastTap = null
      zoomAt(2, pt.x, pt.y)
      if (id) emit('select', id)
    }
    else {
      lastTap = { t: e.timeStamp, x: pt.x, y: pt.y }
      emit('select', id === props.selected ? null : id)
    }
  }
  last = null
}

// pan (animated) so a room sits in the part of the canvas not covered by an overlay of `bottomInset` px
function reveal(id: string, bottomInset: number) {
  const r = props.plan.rooms.find(o => o.id === id)
  if (!r) return
  const [, ry = 0, , rh = 0] = r.rect
  const visible = cssH - bottomInset
  const top = ty + ry * s
  const bottom = ty + (ry + rh) * s
  if (top >= 8 && bottom <= visible - 8) return
  const target = rh * s > visible - 16 ? 8 - ry * s : visible / 2 - (ry + rh / 2) * s
  const from = ty
  const t0 = performance.now()
  const step = (now: number) => {
    const k = Math.min((now - t0) / 220, 1)
    ty = from + (target - from) * (1 - (1 - k) ** 3)
    draw()
    if (k < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

function onLeave() {
  elecTip(null, 0, 0)
  fireTip(null, 0, 0)
  ffTip(null, 0, 0)
  acTip(null, 0, 0)
  waterTip(null, 0, 0)
  if (hover.value) {
    hover.value = null
    draw()
  }
}

function onWheel(e: WheelEvent) {
  e.preventDefault()
  const pt = local(e)
  elecTip(null, 0, 0)
  fireTip(null, 0, 0)
  ffTip(null, 0, 0)
  acTip(null, 0, 0)
  waterTip(null, 0, 0)
  zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, pt.x, pt.y)
}

defineExpose({
  zoomIn: () => zoomAt(1.3, cssW / 2, cssH / 2),
  zoomOut: () => zoomAt(1 / 1.3, cssW / 2, cssH / 2),
  fit,
  reveal,
})

let ro: ResizeObserver | null = null
onMounted(() => {
  buildPaths()
  ro = new ResizeObserver(resize)
  if (wrap.value) ro.observe(wrap.value)
  resize()
  document.fonts?.ready.then(() => {
    layoutKey = ''
    draw()
  })
})
onBeforeUnmount(() => ro?.disconnect())

watch(() => [props.selected, props.showDims, props.showLabels, props.showComm, props.showElec, props.showFire, props.showFf, props.showAc, props.showWater, props.showFurniture, props.units, colorMode.value], draw)
watch(() => props.showContext, fit)
watch(() => [props.showElec, props.showFire, props.showFf, props.showAc, props.showWater], () => {
  elecTip(null, 0, 0)
  fireTip(null, 0, 0)
  ffTip(null, 0, 0)
  acTip(null, 0, 0)
  waterTip(null, 0, 0)
})
</script>

<template>
  <div ref="wrap" class="relative w-full h-full select-none">
    <canvas
      ref="canvas"
      class="block touch-none"
      :class="hover ? 'cursor-pointer' : 'cursor-grab'"
      role="img"
      :aria-label="`Flat 06 typical floor plan, dimensions in ${units === 'mm' ? 'millimetres' : 'feet and inches'}. Click or tap a room to select it.`"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @pointerleave="onLeave"
      @wheel="onWheel"
    />
    <div
      v-if="tip"
      class="pointer-events-none absolute z-10 max-w-72 rounded-md bg-inverted px-2.5 py-1.5 text-xs text-inverted shadow-lg"
      :style="{ left: Math.min(tip.x + 14, cssW - 296) + 'px', top: Math.max(Math.min(tip.y - 52, cssH - 60 - tip.rows.length * 18), 4) + 'px' }"
    >
      <div class="font-semibold">{{ tip.title }}</div>
      <div class="opacity-80">{{ tip.sub }}</div>
      <ul v-if="tip.rows.length" class="mt-1 space-y-0.5">
        <li v-for="(r, i) in tip.rows" :key="i" class="flex items-center gap-1.5">
          <span class="size-2 rounded-full shrink-0" :style="{ background: r.color }" />{{ r.label }}
        </li>
      </ul>
    </div>
  </div>
</template>
