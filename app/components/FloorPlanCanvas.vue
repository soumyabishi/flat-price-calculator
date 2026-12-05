<script setup lang="ts">
// Canvas renderer for the Flat 06 typical floor plan.
// Plan units: 1 unit = 10 mm, origin top-left, x → east, y → south.

import type { PlanData, PlanElecPoint, PlanText } from '~/types/floor-plan'

const props = withDefaults(defineProps<{
  plan: PlanData
  selected?: string | null
  showDims?: boolean
  showMep?: boolean
  showFurniture?: boolean
  showContext?: boolean
  showComm?: boolean
  showElec?: boolean
  showLabels?: boolean
  units?: 'ftin' | 'mm'
}>(), { selected: null, showDims: true, showMep: false, showFurniture: false, showContext: true, showComm: false, showElec: false, showLabels: true, units: 'ftin' })

const emit = defineEmits<{ select: [id: string | null] }>()

const wrap = ref<HTMLDivElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const hover = ref<string | null>(null)
const tip = ref<{ x: number, y: number, title: string, sub: string } | null>(null)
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

const MEP_COLOR = { e: '#d97706', p: '#2563eb', f: '#dc2626' } as const

function palette() {
  const dark = colorMode.value === 'dark'
  return dark
    ? { bg: '#171717', wall: '#737373', wallEdge: '#a3a3a3', line: '#d4d4d4', thin: '#737373', dim: '#a3a3a3', dimText: '#d4d4d4', label: '#fafafa', sub: '#d4d4d4', furn: '#525252', ctxWall: '#404040', ctxLine: '#525252', ctxText: '#8a8a8a', hover: 'rgba(250,250,250,.07)', sel: 'rgba(74,222,128,.16)', selEdge: '#4ade80' }
    : { bg: '#ffffff', wall: '#b5b5b5', wallEdge: '#6b6b6b', line: '#262626', thin: '#a3a3a3', dim: '#737373', dimText: '#404040', label: '#171717', sub: '#404040', furn: '#c4c4c4', ctxWall: '#dcdcdc', ctxLine: '#b0b0b0', ctxText: '#8a8a8a', hover: 'rgba(23,23,23,.05)', sel: 'rgba(22,163,74,.14)', selEdge: '#16a34a' }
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

  // junction box
  const [jx = 0, jy = 0] = cm.junction
  const js = Math.max(16 * px, 12)
  ctx.fillStyle = COMM_ROUTE_COLOR
  ctx.strokeStyle = p.bg
  ctx.lineWidth = 2 * px
  ctx.beginPath()
  ctx.roundRect(jx - js / 2, jy - js / 2, js, js, js * 0.2)
  ctx.fill()
  ctx.stroke()
  ctx.font = `700 ${js * 0.5}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff'
  ctx.fillText('J', jx, jy + js * 0.03)

  // outlets: coloured badges with a short code. Outlets sharing a plate sit ~250 mm apart, so when zoomed out
  // spread each pair along its own axis until the badges just touch instead of overlapping.
  const r = Math.max(13 * px, 9)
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
      placed.push({ o, x: cx + Math.cos(a) * t, y: cy + Math.sin(a) * t })
    })
  }
  for (const { o, x, y } of placed) {
    const kind = COMM_KINDS[o.k]
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = kind.color
    ctx.fill()
    ctx.lineWidth = 2 * px
    ctx.strokeStyle = p.bg
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.font = `700 ${r * (kind.badge.length > 2 ? 0.62 : 0.8)}px ${FONT}`
    ctx.fillText(kind.badge, x, y + r * 0.04)
  }
  ctx.restore()
}

// on-screen size of an electrical symbol, in plan units: fixed in pixels, but never smaller than `min` units
const elecR = (px: number, k: PlanElecPoint['k']) => {
  const big = k === 'fan' || k === 'switch' || k === 'db'
  // shrink when zoomed far out (phones) so the symbols don't bury the plan
  const f = Math.min(1, Math.sqrt(s / 0.8))
  return Math.max((big ? 10 : 7.5) * f * px, big ? 8 : 6)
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
  // tube lights first: a thick bar along the drawn batten
  for (const e of pts) {
    if (e.k !== 'tube') continue
    ctx.beginPath()
    ctx.moveTo(e.x1!, e.y1!)
    ctx.lineTo(e.x2!, e.y2!)
    ctx.lineWidth = Math.max(9 * px, 6)
    ctx.strokeStyle = p.bg
    ctx.stroke()
    ctx.lineWidth = Math.max(5 * px, 4)
    ctx.strokeStyle = elecColor('tube')
    ctx.stroke()
  }
  for (const e of pts) {
    const col = elecColor(e.k)
    const r = elecR(px, e.k)
    const { x, y } = e
    ctx.fillStyle = col
    ctx.strokeStyle = col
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
      case 'fan':
      case 'exhaust': {
        const R = e.k === 'fan' ? r * 1.25 : r
        if (e.k === 'exhaust') {
          ctx.beginPath()
          ctx.arc(x, y, R, 0, Math.PI * 2)
          ctx.fillStyle = p.bg
          ctx.fill()
          ctx.lineWidth = 1.6 * px
          ctx.stroke()
          ctx.fillStyle = col
        }
        // three blades
        ctx.beginPath()
        for (let i = 0; i < 3; i++) {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3
          const L = R * (e.k === 'fan' ? 1 : 0.8)
          ctx.ellipse(x + Math.cos(a) * L * 0.55, y + Math.sin(a) * L * 0.55, L * 0.45, L * 0.18, a, 0, Math.PI * 2)
        }
        ctx.fill()
        ctx.beginPath()
        ctx.arc(x, y, R * 0.2, 0, Math.PI * 2)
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
        // round socket face with two pin holes
        ctx.beginPath()
        ctx.arc(x, y, r * 0.8, 0, Math.PI * 2)
        ctx.fill()
        halo(1.5)
        ctx.fillStyle = '#fff'
        ctx.beginPath()
        ctx.arc(x - r * 0.28, y - r * 0.08, r * 0.13, 0, Math.PI * 2)
        ctx.arc(x + r * 0.28, y - r * 0.08, r * 0.13, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillRect(x - r * 0.06, y + r * 0.22, r * 0.12, r * 0.24)
        break
      }
      case 'db': {
        const w = r * 1.1
        const h = r * 0.8
        ctx.beginPath()
        ctx.roundRect(x - w, y - h, 2 * w, 2 * h, h * 0.25)
        ctx.fill()
        halo(1.5)
        ctx.fillStyle = '#fff'
        ctx.font = `700 ${h * 1.05}px ${FONT}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('DB', x, y + h * 0.05)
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
  // point numbers (what the drawing calls each light / fan / board) once zoomed in enough to read them
  if (s > 1.05) {
    const fs = 11 * px
    ctx.font = `700 ${fs}px ${FONT}`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    for (const e of pts) {
      if (!e.pt) continue
      const r = elecR(px, e.k) * (e.k === 'fan' ? 1.25 : 1)
      const lx = e.x + r + 2 * px
      ctx.lineWidth = 3 * px
      ctx.strokeStyle = p.bg
      ctx.strokeText(e.pt, lx, e.y)
      ctx.fillStyle = elecColor(e.k)
      ctx.fillText(e.pt, lx, e.y)
    }
  }
  ctx.restore()
}

function elecAt(cx: number, cy: number) {
  if (!props.showElec || !props.plan.elec) return null
  const x = (cx - tx) / s
  const y = (cy - ty) / s
  const px = 1 / s
  let best: { e: PlanElecPoint, d: number } | null = null
  for (const e of props.plan.elec.points) {
    let d = Math.hypot(e.x - x, e.y - y)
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

function elecTip(e: PlanElecPoint | null, cx: number, cy: number) {
  if (!e) {
    tip.value = null
    return
  }
  const kind = ELEC_KINDS[e.k]
  let title = kind.label
  let sub = e.note || kind.hint
  if (e.pt && e.k === 'switch') sub = 'Switches ' + describeSwitched(e.pt, props.plan.elec!.points).join(', ')
  else if (e.pt) title += ` · point ${e.pt}`
  tip.value = { x: cx, y: cy, title, sub }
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
    if (e.pointerType === 'mouse') elecTip(elecAt(pt.x, pt.y), pt.x, pt.y)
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
  tip.value = null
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
    if (touch) elecTip(elecAt(pt.x, pt.y), pt.x, pt.y)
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
  tip.value = null
  if (hover.value) {
    hover.value = null
    draw()
  }
}

function onWheel(e: WheelEvent) {
  e.preventDefault()
  const pt = local(e)
  tip.value = null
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

watch(() => [props.selected, props.showDims, props.showLabels, props.showMep, props.showComm, props.showElec, props.showFurniture, props.units, colorMode.value], draw)
watch(() => props.showContext, fit)
watch(() => props.showElec, () => (tip.value = null))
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
      class="pointer-events-none absolute z-10 max-w-60 rounded-md bg-inverted px-2.5 py-1.5 text-xs text-inverted shadow-lg"
      :style="{ left: Math.min(tip.x + 14, cssW - 250) + 'px', top: Math.max(tip.y - 52, 4) + 'px' }"
    >
      <div class="font-semibold">{{ tip.title }}</div>
      <div class="opacity-80">{{ tip.sub }}</div>
    </div>
  </div>
</template>
