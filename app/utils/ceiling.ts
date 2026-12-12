// False ceiling plans (reflected ceiling plans), one per room, in a flat, minimal style: the ceiling is the painted
// slab at 9'7", with a narrow gypsum strip dropped 6" along the walls. At the wall, the strip leaves an open slot
// with an LED strip inside that washes light down the wall, so each wall seems lit from a gap in the ceiling.
// Slim linear lights run along the room on the slab, fed from inside the strips. Plan units as in
// ~/types/floor-plan (1 unit = 10 mm).
//
// Two kinds of wall get no strip:
//   · the wall with the room's sprinkler: a wall sprinkler sits a few inches below the slab, so a strip there would
//     block its spray. That wall gets a slim surface LED profile on the slab instead, with a break at the head;
//   · a wall whose joinery already runs to the slab (Bedroom 3's wardrobe).
// The slot is boxed in over wardrobes that finish under the strip and over every AC. Smoke and heat detectors stay
// on the slab, where the builder put them.
import type { PlanData } from '~/types/floor-plan'

export type CeilSide = 'n' | 's' | 'e' | 'w'
export type CeilingLightKind = 'linear' | 'down' | 'spot' | 'surface' | 'cap'

export interface CeilingLight {
  id: string
  k: CeilingLightKind
  x: number
  y: number
  x2?: number // a linear light runs from (x, y) to (x2, y2)
  y2?: number
  label: string
  note?: string
}

// floating panel: a rounded rectangle in plan units, hung at the band's height
export interface CeilingRaft {
  rect: [number, number, number, number]
  label: string // what it floats over
}

export interface CeilingDesign {
  room: string
  title: string
  // area the ceiling covers, if not the whole room (e.g. stops at a wardrobe that runs to the slab)
  rect?: [number, number, number, number]
  drop: number // mm: how far the band's underside sits below the slab
  band: Partial<Record<CeilSide, number>> // strip width from that wall, in mm; a missing side has no strip
  slot?: Partial<Record<CeilSide, number>> // mm: the open LED slot at the wall, inside that side's strip
  closed?: Partial<Record<CeilSide, [number, number][]>> // stretches along the wall (plan units) where the slot is boxed in
  wash?: CeilSide[] // sides without a strip that get a slim surface wall-wash LED profile on the slab
  curved?: boolean // round the opening's corners
  why: Record<CeilSide, string> // what each wall gets, and why
  cove: boolean // any wall-washing LED at all
  lights: CeilingLight[]
  notes: string[]
  raft?: CeilingRaft
  noRaft?: string // why this room has no floating panel
}

export const SLAB_MM = 2921 // 9'7", measured on site
export const FAN_SWEEP_MM = 1200 // 48" ceiling fans
export const AC_GAP_MM = 150 // free space a split AC needs above it to draw air in
export const FAN_DROP_MM = 380 // slab to fan blades with the usual 12" downrod
export const CORNER_MM = 300 // radius of the curved corners where two band sides meet
export const RAFT_RADIUS_MM = 225 // corner radius of a floating panel
export const RAFT_THICK_MM = 100 // floating panel: board on a frame, its LED strip on top
export const RAFT_SPRINKLER_MM = 1200 // keep a floating panel this far from the sprinkler wall
export const RAFT_CLEAR_MM = 300 // …and this far from detectors and the band's edge
export const AC_CLOSE = 55 // plan units each side of an AC's centre where the slot is boxed in
export const WASH_GAP = 30 // …and where a wall-wash profile breaks, each side of a sprinkler head
export const WASH_W = 5 // a surface wall-wash profile is about 50 mm wide
export const LINE_CLEAR_MM = 250 // keep linear lights this far from detectors

export const SIDE_NAME: Record<CeilSide, string> = { n: 'North', s: 'South', e: 'East', w: 'West' }

export const CEILING_LIGHT_KINDS: Record<CeilingLightKind, { label: string, hint: string }> = {
  linear: { label: 'Linear light', hint: 'Slim black surface profile on the slab, about 1½" wide, warm white (3000 K), anti-glare diffuser; fed from inside the strip at its end' },
  down: { label: 'Downlight', hint: '3"–4" recessed COB downlight in the band, 7–9 W, warm white (3000 K)' },
  spot: { label: 'Adjustable spot', hint: 'Recessed spot that tilts about 30°, aimed at what it lights' },
  surface: { label: 'Surface light', hint: 'Existing slab point: a slim surface-mounted LED panel' },
  cap: { label: 'Point not used', hint: 'Existing slab point: cap the wire, its circuit feeds the new lights' },
}
export const COVE_COLOR = '#f59e0b'
export const BAND_EDGE_COLOR = '#a16207'

// ---- the designs ----

const W = (mm: number) => mm / 10
const L = (id: string, x: number, y: number, x2: number, y2: number, label: string, note?: string): CeilingLight => ({ id, k: 'linear', x, y, x2, y2, label, note })
const WASH_WHY = (where: string) => `No strip: the wall sprinkler is here, ${where}. A slim surface LED profile on the slab washes this wall instead, with a break of 1'0" either side of the head`

export const CEILINGS: Record<string, CeilingDesign> = {
  'bedroom-2': {
    room: 'bedroom-2',
    title: 'Flat 9\'7" ceiling · glowing wall slots on the north, west and south · two linear lights',
    drop: 150,
    band: { n: 255, w: 610, s: 255 },
    slot: { n: 75, w: 150, s: 75 },
    closed: { n: [[122.5, 183.5]], w: [[32.5, 236]] },
    wash: ['e'],
    why: {
      n: 'A 10" strip with a 3" slot at the wall: its LED washes light down the wall behind the desk',
      w: 'A 2\'0" strip: boxed in over the wardrobe (its loft stops under it), with a 6" slot over the window seat that holds the curtain track and the LED',
      s: 'A 10" strip with a 3" slot washing the TV wall; the slot is boxed in over the AC',
      e: WASH_WHY('at the bed head'),
    },
    cove: true,
    lights: [
      L('L1', 230, 58, 230, 342, 'Linear light, west', 'Over the window-seat side of the room'),
      L('L2', 452, 58, 452, 342, 'Linear light, east', 'Crosses the bed about 2\' from the head wall: pick a deep-set anti-glare profile'),
    ],
    notes: [
      'The wardrobe loft finishes against the strip\'s underside (9\'1"), not the slab: no gap to fill above it.',
      'The curtains hang from the track inside the west slot, so they glow when the LED is on.',
      'Both lines stay clear of the fan\'s sweep, so there\'s no flicker.',
    ],
  },

  'master-bedroom': {
    room: 'master-bedroom',
    title: 'Flat 9\'7" ceiling · glowing wall slots on the north, west and south · two linear lights either side of the bed',
    drop: 150,
    band: { n: 255, w: 610, s: 255 },
    slot: { n: 75, w: 150, s: 75 },
    closed: { w: [[868, 1081.5]], s: [[122.5, 183.5]] },
    wash: ['e'],
    why: {
      n: 'A 10" strip with a 3" slot washing the TV wall; the slot is boxed in over the AC',
      w: 'A 2\'0" strip: a 6" curtain-and-LED slot over the window seat, boxed in over the wardrobe and open shelves, which stop under it',
      s: 'A 10" strip with a 3" slot washing the bed-head wall: soft light behind the bed, none in your eyes',
      e: WASH_WHY('over the desk'),
    },
    cove: true,
    lights: [
      L('L1', 226, 753, 226, 1056, 'Linear light, west of the bed', 'Just past the bed\'s edge, over the dresser side'),
      L('L2', 450, 753, 450, 1056, 'Linear light, east of the bed'),
    ],
    notes: [
      'The wardrobe and open shelves finish against the strip\'s underside (9\'1").',
      'Neither line crosses the bed, so nothing shines in your eyes lying down.',
      'The desk on the east wall keeps its floor lamp for task light.',
    ],
  },

  'bedroom-3': {
    room: 'bedroom-3',
    title: 'Flat 9\'7" ceiling · glowing wall slots on the east and south · two linear lights clear of the bed',
    rect: [889, 92.5, 307.5, 390.5], // starts at the wardrobe front: the wardrobe runs to the slab
    drop: 150,
    band: { e: 255, s: 255 },
    slot: { e: 75, s: 75 },
    wash: ['w'],
    why: {
      e: 'A 10" strip with a 3" slot washing the bed-head wall: soft light behind the bed, none in your eyes',
      s: 'A 10" strip with a 3" slot over the desk wall; the slot is boxed in over the AC',
      w: WASH_WHY('by the TV'),
      n: 'The wardrobe already runs to the slab (9\'6" loft + 1" filler), and its loft shutters would hit a strip',
    },
    cove: true,
    lights: [
      L('L1', 919, 125, 1171, 125, 'Linear light, north', 'Between the wardrobe and the bed'),
      L('L2', 919, 415, 1171, 415, 'Linear light, south', 'Between the bed and the desk, clear of the smoke detector'),
    ],
    notes: [
      'The wardrobe stays exactly as drawn: the ceiling starts at its front face.',
      'The lines run east–west, either side of the bed, so neither crosses it.',
    ],
  },

  'drawing': {
    room: 'drawing',
    title: 'Flat 9\'7" ceiling · glowing wall slots on the north and west · two linear lights',
    drop: 150,
    band: { n: 255, w: 255 },
    slot: { n: 75, w: 75 },
    wash: ['e'],
    why: {
      n: 'A 10" strip with a 3" slot washing the main-door wall',
      w: 'A 10" strip with a 3" slot behind the sofa; the slot is boxed in over the AC',
      s: 'Open to the dining: no strip, so the two ceilings run on as one flat plane',
      e: WASH_WHY('on the TV wall'),
    },
    cove: true,
    lights: [
      L('L1', 563, 122, 822, 122, 'Linear light, north'),
      L('L2', 563, 320, 822, 320, 'Linear light, south', 'Over the sofa\'s return'),
    ],
    notes: [
      'The lines stop 4" short of the TV wall unit.',
    ],
  },

  'dining': {
    room: 'dining',
    title: 'Flat 9\'7" ceiling · a glowing slot on the pooja side · two linear lights',
    drop: 150,
    band: { e: 255 },
    slot: { e: 75 },
    wash: ['w'],
    why: {
      e: 'A 10" strip with a 3" slot washing the passage wall and the pooja unit',
      n: 'Open to the drawing room: no strip, the ceiling runs on',
      s: 'Open to the living room: no strip, the ceiling runs on',
      w: WASH_WHY('by the toilets; it also breaks over the AC'),
    },
    cove: true,
    lights: [
      L('L1', 476.5, 414, 476.5, 681, 'Linear light, west', 'Over the wash-basin side'),
      L('L2', 783.5, 414, 783.5, 681, 'Linear light, east', 'Over the pooja side'),
    ],
    notes: [
      'The dining table sits under the fan, between the two lines: no pendant over it.',
      'The existing ceiling point 21 feeds the linear lights; it is capped at the slab.',
      'Drawing, dining and living now read as one flat ceiling, framed by the glowing walls.',
    ],
  },

  'living': {
    room: 'living',
    title: 'Flat 9\'7" ceiling · glowing wall slots on the west and south · two linear lights',
    drop: 150,
    band: { w: 255, s: 305 },
    slot: { w: 75, s: 150 },
    wash: ['e'],
    why: {
      w: 'A 10" strip with a 3" slot behind the sofa; the slot is boxed in over the AC',
      s: 'A 1\'0" strip with a 6" slot: it holds the curtain track for the sit-out curtains, and the LED',
      e: WASH_WHY('over the crockery unit'),
      n: 'Open to the dining: no strip, the ceiling runs on',
    },
    cove: true,
    lights: [
      L('L1', 627, 741, 627, 970.5, 'Linear light, west', 'In front of the sofa'),
      L('L2', 809, 741, 809, 970.5, 'Linear light, east'),
    ],
    notes: [
      'The curtains hang straight from the track in the south slot, washed by its LED.',
      'The existing ceiling point 22 feeds the linear lights; it is capped at the slab.',
    ],
  },

  'kitchen': {
    room: 'kitchen',
    title: 'Flat 9\'7" ceiling · closed boxes over the counters · two linear lights',
    drop: 150,
    band: { e: 305, s: 305 },
    why: {
      e: 'A 1\'0" closed box over the hob counter: it hides the chimney duct on its way to the wall sleeve',
      s: 'A 1\'0" closed box over the sink counter',
      n: 'The fridge and tall pantry run high on this wall',
      w: 'The sprinkler is on this wall',
    },
    cove: false,
    lights: [
      L('L1', 934, 750, 934, 903.5, 'Linear light, west'),
      L('L2', 1121, 750, 1121, 903.5, 'Linear light over the hob counter', 'In front of the wall cabinets, so they don\'t shade the counter'),
    ],
    notes: [
      'No glowing slot here: an open slot collects grease and dust over the hob.',
      'Use moisture-resistant (MR, green) gypsum board in the kitchen.',
      'Leave a 2\'×2\' access panel in the east box where the chimney duct bends.',
      'Under-cabinet LED strips light the counters; the lines fill in.',
    ],
  },
}

// ---- geometry ----

export function ceilingRect(plan: PlanData, d: CeilingDesign): [number, number, number, number] {
  if (d.rect) return d.rect
  const r = plan.rooms.find(o => o.id === d.room)
  return (r?.rect ?? [0, 0, 0, 0]) as [number, number, number, number]
}

// the part left at the slab: the room minus the bands
export function ceilingInner(plan: PlanData, d: CeilingDesign): [number, number, number, number] {
  const [x, y, w, h] = ceilingRect(plan, d)
  const n = W(d.band.n ?? 0), s = W(d.band.s ?? 0), e = W(d.band.e ?? 0), ww = W(d.band.w ?? 0)
  return [x + ww, y + n, w - ww - e, h - n - s]
}

// the band's inner edges: where the cove runs, one segment per side with a band
export function ceilingEdges(plan: PlanData, d: CeilingDesign): { side: CeilSide, a: [number, number], b: [number, number] }[] {
  const [x, y, w, h] = ceilingInner(plan, d)
  const out: { side: CeilSide, a: [number, number], b: [number, number] }[] = []
  if (d.band.n) out.push({ side: 'n', a: [x, y], b: [x + w, y] })
  if (d.band.s) out.push({ side: 's', a: [x, y + h], b: [x + w, y + h] })
  if (d.band.w) out.push({ side: 'w', a: [x, y], b: [x, y + h] })
  if (d.band.e) out.push({ side: 'e', a: [x + w, y], b: [x + w, y + h] })
  return out
}

// the opening's outline, curved where two band sides meet. seg[i] says what the edge from pts[i] to pts[i+1]
// runs along: a side of the room (a band edge if that side has a band, else the wall) or a curved corner.
export type OutlineSeg = CeilSide | 'arc'
export function ceilingOutline(plan: PlanData, d: CeilingDesign): { pts: [number, number][], seg: OutlineSeg[] } {
  const [x, y, w, h] = ceilingInner(plan, d)
  const x1 = x + w, y1 = y + h
  const r = d.curved ? Math.min(CORNER_MM / 10, w / 2, h / 2) : 0
  const pts: [number, number][] = []
  const seg: OutlineSeg[] = []
  // corners clockwise (y down), each with the arc centre, its sweep and the side that follows it
  const corners: { a: CeilSide, b: CeilSide, cx: number, cy: number, px: number, py: number, from: number, next: CeilSide }[] = [
    { a: 'w', b: 'n', cx: x + r, cy: y + r, px: x, py: y, from: Math.PI, next: 'n' },
    { a: 'n', b: 'e', cx: x1 - r, cy: y + r, px: x1, py: y, from: -Math.PI / 2, next: 'e' },
    { a: 'e', b: 's', cx: x1 - r, cy: y1 - r, px: x1, py: y1, from: 0, next: 's' },
    { a: 's', b: 'w', cx: x + r, cy: y1 - r, px: x, py: y1, from: Math.PI / 2, next: 'w' },
  ]
  const STEPS = 8
  for (const c of corners) {
    if (d.band[c.a] && d.band[c.b] && r > 0) {
      for (let i = 0; i <= STEPS; i++) {
        const t = c.from + (Math.PI / 2) * (i / STEPS)
        pts.push([c.cx + r * Math.cos(t), c.cy + r * Math.sin(t)])
        seg.push(i < STEPS ? 'arc' : c.next)
      }
    }
    else {
      pts.push([c.px, c.py])
      seg.push(c.next)
    }
  }
  return { pts, seg }
}
export const segIsBand = (d: CeilingDesign, k: OutlineSeg) => k === 'arc' || !!d.band[k]

// the band edge as runs of connected points: where the cove and the step line go
export function ceilingEdgeRuns(plan: PlanData, d: CeilingDesign): [number, number][][] {
  const { pts, seg } = ceilingOutline(plan, d)
  const n = pts.length
  // start just after a wall segment, so a run never wraps round the start
  const start = seg.findIndex(k => !segIsBand(d, k))
  if (start < 0) return [[...pts, pts[0]!]]
  const runs: [number, number][][] = []
  let cur: [number, number][] = []
  for (let k = 1; k <= n; k++) {
    const i = (start + k) % n
    if (segIsBand(d, seg[i]!)) {
      if (!cur.length) cur.push(pts[i]!)
      cur.push(pts[(i + 1) % n]!)
    }
    else if (cur.length) {
      runs.push(cur)
      cur = []
    }
  }
  if (cur.length) runs.push(cur)
  return runs
}

// ---- wall slots and wall-wash profiles ----

export interface CeilRun {
  side: CeilSide
  a: [number, number] // along the wall face
  b: [number, number]
  rect: [number, number, number, number] // the open slot (or the profile) in plan
}

// what's left of [lo, hi] after cutting out the given stretches
function stretches(lo: number, hi: number, cuts: [number, number][]): [number, number][] {
  let out: [number, number][] = [[lo, hi]]
  for (const [c0, c1] of cuts) {
    const next: [number, number][] = []
    for (const [p, q] of out) {
      if (c1 <= p || c0 >= q) next.push([p, q])
      else {
        if (c0 > p) next.push([p, c0])
        if (c1 < q) next.push([c1, q])
      }
    }
    out = next
  }
  return out.filter(([p, q]) => q - p > 2)
}

function runsAlong(plan: PlanData, d: CeilingDesign, side: CeilSide, depth: number, cuts: [number, number][]): CeilRun[] {
  const [x, y, w, h] = ceilingRect(plan, d)
  const horiz = side === 'n' || side === 's'
  return stretches(horiz ? x : y, horiz ? x + w : y + h, cuts).map(([p, q]): CeilRun => {
    switch (side) {
      case 'n': return { side, a: [p, y], b: [q, y], rect: [p, y, q - p, depth] }
      case 's': return { side, a: [p, y + h], b: [q, y + h], rect: [p, y + h - depth, q - p, depth] }
      case 'w': return { side, a: [x, p], b: [x, q], rect: [x, p, depth, q - p] }
      default: return { side, a: [x + w, p], b: [x + w, q], rect: [x + w - depth, p, depth, q - p] }
    }
  })
}

// where a wall-mounted point sits along its wall
const alongWall = (side: CeilSide, x: number, y: number) => (side === 'n' || side === 's' ? x : y)

function acCuts(plan: PlanData, d: CeilingDesign, side: CeilSide): [number, number][] {
  return (plan.ac?.points ?? []).filter(a => a.room === d.room && a.k === 'ac' && a.side === side).map((a) => {
    const c = alongWall(side, a.x, a.y)
    return [c - AC_CLOSE, c + AC_CLOSE]
  })
}

// the open LED slots at the walls, boxed in over joinery and ACs
export function ceilingSlots(plan: PlanData, d: CeilingDesign): CeilRun[] {
  const out: CeilRun[] = []
  for (const side of ['n', 'e', 's', 'w'] as CeilSide[]) {
    const mm = d.slot?.[side]
    if (!mm || !d.band[side]) continue
    out.push(...runsAlong(plan, d, side, W(mm), [...(d.closed?.[side] ?? []), ...acCuts(plan, d, side)]))
  }
  return out
}

// the surface wall-wash profiles, broken at the sprinkler head and over ACs
export function ceilingWash(plan: PlanData, d: CeilingDesign): CeilRun[] {
  const out: CeilRun[] = []
  for (const side of d.wash ?? []) {
    const heads = (plan.firefighting?.points ?? []).filter(f => f.room === d.room && f.k === 'sprinkler' && f.side === side)
      .map((f): [number, number] => {
        const c = alongWall(side, f.x, f.y)
        return [c - WASH_GAP, c + WASH_GAP]
      })
    out.push(...runsAlong(plan, d, side, WASH_W, [...heads, ...acCuts(plan, d, side)]))
  }
  return out
}

export const runLength = (r: CeilRun) => Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1])
export const lightLength = (l: CeilingLight) => (l.k === 'linear' ? Math.hypot((l.x2 ?? l.x) - l.x, (l.y2 ?? l.y) - l.y) : 0)

// distance (plan units) from a point to a light: to the nearest point of its line for a linear light
export function lightDist(l: CeilingLight, px: number, py: number) {
  if (l.k !== 'linear') return Math.hypot(l.x - px, l.y - py)
  const x2 = l.x2 ?? l.x, y2 = l.y2 ?? l.y
  const dx = x2 - l.x, dy = y2 - l.y
  const t = Math.max(0, Math.min(1, ((px - l.x) * dx + (py - l.y) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(l.x + dx * t - px, l.y + dy * t - py)
}

// a rounded rectangle as a polygon (plan units)
export function roundRectPts([x, y, w, h]: [number, number, number, number], radius: number): [number, number][] {
  const r = Math.min(radius, w / 2, h / 2)
  const out: [number, number][] = []
  const cs = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]] as const
  for (const [cx, cy, from] of cs) {
    for (let i = 0; i <= 6; i++) {
      const t = from + (Math.PI / 2) * (i / 6)
      out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)])
    }
  }
  return out
}
export const raftPts = (d: CeilingDesign) => (d.raft ? roundRectPts(d.raft.rect, RAFT_RADIUS_MM / 10) : [])

function polyArea(pts: [number, number][]) {
  let a = 0
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i]!, [x1, y1] = pts[(i + 1) % pts.length]!
    a += x0 * y1 - x1 * y0
  }
  return Math.abs(a) / 2
}
function polyLength(pts: [number, number][], closed = false) {
  let l = 0
  for (let i = 1; i < pts.length + (closed ? 1 : 0); i++) {
    const [x0, y0] = pts[i - 1]!, [x1, y1] = pts[i % pts.length]!
    l += Math.hypot(x1 - x0, y1 - y0)
  }
  return l
}

// ---- heights and quantities ----

export function mmFtIn(mm: number) {
  const half = Math.round((mm / 25.4) * 2)
  const ft = Math.floor(half / 24)
  const rest = half - ft * 24
  const inch = `${Math.floor(rest / 2)}${rest % 2 ? '½' : ''}"`
  return ft ? `${ft}'${inch}` : inch
}

export const bandUnderside = (d: CeilingDesign) => SLAB_MM - d.drop

const SQFT = 92903.04 // mm² in a square foot

export function ceilingQuantities(plan: PlanData, d: CeilingDesign) {
  const [, , w, h] = ceilingRect(plan, d)
  const open = polyArea(ceilingOutline(plan, d).pts)
  const raft = raftPts(d)
  const raftArea = raft.length ? polyArea(raft) : 0
  const bandSqft = ((w * h - open) * 100) / SQFT
  const raftSqft = (raftArea * 100) / SQFT
  const slabSqft = ((open - raftArea) * 100) / SQFT
  const wallLed = [...ceilingSlots(plan, d), ...ceilingWash(plan, d)].reduce((t, r) => t + runLength(r), 0)
  const raftCove = raft.length ? polyLength(raft, true) : 0
  const coveFt = d.cove ? ((wallLed + raftCove) * 10) / 304.8 : 0
  const linearFt = (d.lights.reduce((t, l) => t + lightLength(l), 0) * 10) / 304.8
  const lights = d.lights.filter(l => l.k !== 'cap').length
  return { bandSqft: Math.round(bandSqft), raftSqft: Math.round(raftSqft), slabSqft: Math.round(slabSqft), coveFt: Math.round(coveFt), linearFt: Math.round(linearFt), lights }
}

// ---- checks against the services already in the room ----

export interface CeilingCheck {
  level: 'ok' | 'warn' | 'info'
  title: string
  text: string
}

// distance (plan units) from a point to a rectangle; 0 inside it
function rectDist(x: number, y: number, [rx, ry, rw, rh]: [number, number, number, number]) {
  const dx = Math.max(rx - x, 0, x - (rx + rw))
  const dy = Math.max(ry - y, 0, y - (ry + rh))
  return Math.hypot(dx, dy)
}

// every band in the flat, as rectangles, so a detector near a neighbouring room's bulkhead is caught too
function bandRects(plan: PlanData) {
  const out: [number, number, number, number][] = []
  for (const d of Object.values(CEILINGS)) {
    const [x, y, w, h] = ceilingRect(plan, d)
    const n = W(d.band.n ?? 0), s = W(d.band.s ?? 0), e = W(d.band.e ?? 0), ww = W(d.band.w ?? 0)
    if (n) out.push([x, y, w, n])
    if (s) out.push([x, y + h - s, w, s])
    if (ww) out.push([x, y, ww, h])
    if (e) out.push([x + w - e, y, e, h])
    if (d.raft) out.push(d.raft.rect)
  }
  return out
}

const inRaft = (d: CeilingDesign, x: number, y: number) => !!d.raft && x > d.raft.rect[0] && x < d.raft.rect[0] + d.raft.rect[2] && y > d.raft.rect[1] && y < d.raft.rect[1] + d.raft.rect[3]

const mmText = (units: number) => `${mmFtIn(units * 10)} (${Math.round(units * 10)} mm)`

export function ceilingChecks(plan: PlanData, d: CeilingDesign): CeilingCheck[] {
  const out: CeilingCheck[] = []
  const bands = bandRects(plan)
  const under = bandUnderside(d)

  // detectors: should stay on the slab, clear of a band's edge
  for (const f of plan.fire?.points ?? []) {
    if (f.room !== d.room || (f.k !== 'smoke' && f.k !== 'heat')) continue
    const name = f.k === 'smoke' ? 'Smoke detector' : 'Heat detector'
    const dist = Math.min(...bands.map(b => rectDist(f.x, f.y, b)))
    const line = d.lights.filter(l => l.k === 'linear').map(l => ({ l, dd: lightDist(l, f.x, f.y) })).sort((p, q) => p.dd - q.dd)[0]
    if (line && line.dd * 10 < LINE_CLEAR_MM) out.push({ level: 'warn', title: `${line.l.id} runs close to the ${name.toLowerCase()}`, text: `Only ${mmText(line.dd)} away. Keep a linear light ${mmFtIn(LINE_CLEAR_MM)} from it.` })
    if (dist === 0) out.push({ level: 'warn', title: `${name} is under the strip`, text: 'It has to come down onto the strip: ask the fire alarm contractor to extend its wiring before the board is closed.' })
    else if (dist < 30) out.push({ level: 'warn', title: `${name} is close to the strip`, text: `Only ${mmText(dist)} from the strip's edge. Keep it at least 1'0" (300 mm) away so smoke isn't held back by the step.` })
    else out.push({ level: 'ok', title: `${name} stays where it is`, text: `On the slab, ${mmText(dist)} from the nearest strip. No shifting needed.` })
  }

  // sprinklers: the band must not run along their wall
  for (const f of plan.firefighting?.points ?? []) {
    if (f.room !== d.room || f.k !== 'sprinkler' || !f.side) continue
    if (d.band[f.side]) out.push({ level: 'warn', title: 'A strip runs along the sprinkler wall', text: 'The fire contractor will have to lower the head below the strip, at about ₹5,000–6,000 a head.' })
    else out.push({ level: 'ok', title: 'Sprinkler stays where it is', text: `No strip on the ${SIDE_NAME[f.side].toLowerCase()} wall, so the head keeps its height and its spray isn't blocked.` })
    if (d.wash?.includes(f.side)) out.push({ level: 'info', title: 'Wall-wash profile beside the sprinkler', text: `A slim LED profile (about 1½" deep) on the slab along this wall, stopping ${mmFtIn(WASH_GAP * 10)} either side of the head. It sits above the head and behind its spray; ask the building's fire contractor to confirm.` })
  }

  // split ACs: under a band, the unit needs space above it
  for (const a of plan.ac?.points ?? []) {
    if (a.room !== d.room || a.k !== 'ac' || !a.side) continue
    if (d.band[a.side]) {
      out.push({ level: 'info', title: `${a.pt} indoor unit sits under the strip`, text: `Mount it with its top at ${mmFtIn(under - AC_GAP_MM)} or lower: ${mmFtIn(AC_GAP_MM)} below the strip's underside (${mmFtIn(under)}) so it can draw air in.${d.slot?.[a.side] ? ` The slot is boxed in for ${mmFtIn(AC_CLOSE * 20)} over it, so the LED doesn't light the unit.` : ''}` })
    }
    else {
      out.push({ level: 'ok', title: `${a.pt} indoor unit has no band over it`, text: `Mount it with its top at least ${mmFtIn(AC_GAP_MM)} below the slab, at ${mmFtIn(SLAB_MM - AC_GAP_MM)} or lower.` })
    }
  }

  // fans: lights inside the sweep flicker as the blades pass under them
  const sweep = W(FAN_SWEEP_MM / 2 + 150)
  for (const e of plan.elec?.points ?? []) {
    if (e.room !== d.room || e.k !== 'fan') continue
    const near = d.lights.filter(l => l.k !== 'cap' && lightDist(l, e.x, e.y) < sweep)
    if (near.length) out.push({ level: 'warn', title: `Light${near.length > 1 ? 's' : ''} inside fan ${e.pt}'s sweep`, text: `${near.map(l => l.id).join(', ')} will flicker as the blades pass under ${near.length > 1 ? 'them' : 'it'}. Move ${near.length > 1 ? 'them' : 'it'} at least ${mmFtIn(FAN_SWEEP_MM / 2 + 150)} from the fan's centre.` })
    else if (!inRaft(d, e.x, e.y)) out.push({ level: 'ok', title: `Fan ${e.pt} stays on the slab`, text: `It hangs from the existing slab hook with its usual downrod, and no light is inside its sweep, so nothing flickers.` })
  }

  // floating panel: clear of the sprinkler's spray, the detectors and the band; the fan passes through it
  if (d.raft) {
    const rr = d.raft.rect
    for (const f of plan.firefighting?.points ?? []) {
      if (f.room !== d.room || f.k !== 'sprinkler' || !f.side) continue
      const [x, y, w, h] = rr
      const gap = { w: x - f.x, e: f.x - (x + w), n: y - f.y, s: f.y - (y + h) }[f.side]
      if (gap * 10 < RAFT_SPRINKLER_MM) out.push({ level: 'warn', title: 'Floating panel is close to the sprinkler wall', text: `Only ${mmText(gap)} away: it may block the spray. Keep it ${mmFtIn(RAFT_SPRINKLER_MM)} away.` })
      else out.push({ level: 'info', title: 'Floating panel is clear of the sprinkler wall', text: `${mmText(gap)} from it. The spray throws across the room just under the ceiling, so ask the fire contractor to confirm the panel doesn't block it.` })
    }
    for (const f of plan.fire?.points ?? []) {
      if (f.room !== d.room || (f.k !== 'smoke' && f.k !== 'heat')) continue
      const dist = rectDist(f.x, f.y, rr)
      if (dist * 10 < RAFT_CLEAR_MM) out.push({ level: 'warn', title: 'Floating panel crowds the detector', text: `Only ${mmText(dist)} away. Keep it ${mmFtIn(RAFT_CLEAR_MM)} clear so smoke reaches the detector.` })
    }
    for (const e of plan.elec?.points ?? []) {
      if (e.room !== d.room || e.k !== 'fan') continue
      if (inRaft(d, e.x, e.y)) out.push({ level: 'info', title: `Fan ${e.pt} hangs through the floating panel`, text: `Its downrod passes through a hole in the panel to the slab hook. With the usual 12" downrod the blades sit about ${mmFtIn(bandUnderside(d) - (SLAB_MM - FAN_DROP_MM))} below the panel.` })
    }
  }

  // lights that land on the band's edge
  const own = ceilingEdges(plan, d)
  for (const l of d.lights) {
    if (l.k !== 'surface' || !own.length) continue
    const edge = Math.min(...own.map(({ a, b }) => rectDist(l.x, l.y, [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])])))
    if (edge < 20) out.push({ level: 'warn', title: `${l.id} is on the band's edge`, text: `Only ${mmText(Math.max(edge, 0))} from the band. Shift it into the centre or cap it.` })
  }
  return out
}
