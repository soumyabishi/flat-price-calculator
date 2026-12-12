// False ceiling plans (reflected ceiling plans), one per room: a gypsum band dropped around some walls with an
// LED cove at its inner edge, the centre left at the slab. Plan units as in ~/types/floor-plan (1 unit = 10 mm).
//
// The band skips two kinds of wall:
//   · the wall with the room's sprinkler: a wall sprinkler sits a few inches below the slab, so a dropped band
//     there would hide it or block its spray, and the head would have to be lowered by the fire contractor;
//   · a wall whose joinery already runs to the slab (Bedroom 3's wardrobe), because loft shutters that open above
//     the band's underside would hit it.
// Smoke and heat detectors all fall in the part left at the slab, so they stay where the builder put them.
//
// Where two band sides meet, the opening's corner is curved (CORNER_MM radius). Where there's room, a floating
// panel hangs in the opening: a gypsum island at the band's height with an LED strip hidden on its top edges,
// so it seems to float in its own glow. It keeps 4'0" from the sprinkler wall (the spray throws across the room
// just under the ceiling), 1'0" from detectors and from the band, and the fan's downrod passes through it.
import type { PlanData } from '~/types/floor-plan'

export type CeilSide = 'n' | 's' | 'e' | 'w'
export type CeilingLightKind = 'down' | 'spot' | 'surface' | 'cap'

export interface CeilingLight {
  id: string
  k: CeilingLightKind
  x: number
  y: number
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
  band: Partial<Record<CeilSide, number>> // band width from that wall, in mm; a missing side has no band
  why: Record<CeilSide, string> // why each wall has (or doesn't have) a band
  cove: boolean // LED strip in a cove along the band's inner edge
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

export const SIDE_NAME: Record<CeilSide, string> = { n: 'North', s: 'South', e: 'East', w: 'West' }

export const CEILING_LIGHT_KINDS: Record<CeilingLightKind, { label: string, hint: string }> = {
  down: { label: 'Downlight', hint: '3"–4" recessed COB downlight in the band, 7–9 W, warm white (3000 K)' },
  spot: { label: 'Adjustable spot', hint: 'Recessed spot that tilts about 30°, aimed at what it lights' },
  surface: { label: 'Surface light', hint: 'Existing slab point: a slim surface-mounted LED panel' },
  cap: { label: 'Point not used', hint: 'Existing slab point: cap the wire, its circuit feeds the new lights' },
}
export const COVE_COLOR = '#f59e0b'
export const BAND_EDGE_COLOR = '#a16207'

// ---- the designs ----

// a downlight on a band's centre line, `along` plan units from the room's west / north corner
const W = (mm: number) => mm / 10

export const CEILINGS: Record<string, CeilingDesign> = {
  'bedroom-2': {
    room: 'bedroom-2',
    title: 'U-shaped band on the north, west and south walls · cove light · the centre stays at 9\'7"',
    drop: 150,
    band: { n: 610, w: 610, s: 610 },
    why: {
      n: 'Over the study desk: two downlights light the desk from in front, not from behind your head',
      w: 'Over the wardrobe and window seat: the wardrobe loft stops under the band, and the band hides the curtain track',
      s: 'Over the TV wall: the AC stays under the band (see the check below)',
      e: 'The wall sprinkler is on this wall, at the bed head',
    },
    cove: true,
    lights: [
      { id: 'D1', k: 'down', x: 225, y: 62.5, label: 'Desk downlight', note: 'Lights the desk from the front' },
      { id: 'D2', k: 'down', x: 330, y: 62.5, label: 'Desk downlight' },
      { id: 'D3', k: 'down', x: 440, y: 62.5, label: 'Downlight by the bedside table' },
      { id: 'D4', k: 'down', x: 152.5, y: 296, label: 'Reading light over the window seat' },
      { id: 'D5', k: 'down', x: 180, y: 337.5, label: 'South-wall downlight', note: 'Kept clear of the AC' },
      { id: 'D6', k: 'down', x: 435, y: 337.5, label: 'South-wall downlight', note: 'Kept clear of the AC' },
    ],
    noRaft: 'The sprinkler is on the bed-head wall and sprays across the bed: a floating panel over it would block the spray.',
    notes: [
      'The wardrobe loft finishes against the band\'s underside (9\'1"), not the slab: no gap to fill above it.',
      'Leave a 6" (150 mm) curtain pocket in the west band, in front of the window, so the track hides in the ceiling.',
      'No downlights over the bed: the cove and the bedside wall light do that job without glare.',
    ],
  },

  'master-bedroom': {
    room: 'master-bedroom',
    title: 'U-shaped band on the north, west and south walls · cove light · the centre stays at 9\'7"',
    drop: 150,
    band: { n: 610, w: 610, s: 610 },
    why: {
      n: 'Over the TV / AC wall: the AC stays under the band',
      w: 'Over the window seat and wardrobe: the band hides the curtain track and the wardrobe loft stops under it',
      s: 'Over the bed head: two downlights over the bedsides, none over the pillows',
      e: 'The wall sprinkler is on this wall, over the desk',
    },
    cove: true,
    lights: [
      { id: 'D1', k: 'down', x: 215, y: 757.5, label: 'North-wall downlight', note: 'Kept clear of the AC' },
      { id: 'D2', k: 'down', x: 455, y: 757.5, label: 'North-wall downlight', note: 'Kept clear of the AC' },
      { id: 'D3', k: 'down', x: 152.5, y: 800, label: 'Reading light over the window seat' },
      { id: 'D4', k: 'down', x: 205, y: 1051.5, label: 'Bedside downlight, west', note: 'Over the dresser side, not over the pillow' },
      { id: 'D5', k: 'down', x: 420, y: 1051.5, label: 'Bedside downlight, east', note: 'Over the bedside, not over the pillow' },
    ],
    raft: { rect: [250, 870, 150, 120], label: 'over the bed' },
    notes: [
      'The wardrobe and open shelves finish against the band\'s underside (9\'1").',
      'Leave a 6" (150 mm) curtain pocket in the west band, in front of the window.',
      'The desk on the east wall has no band over it: it keeps its floor lamp for task light.',
    ],
  },

  'bedroom-3': {
    room: 'bedroom-3',
    title: 'L-shaped band on the east and south walls · cove light · the centre stays at 9\'7"',
    rect: [889, 92.5, 307.5, 390.5], // starts at the wardrobe front: the wardrobe runs to the slab
    drop: 150,
    band: { e: 610, s: 610 },
    why: {
      e: 'Over the bed head: two downlights over the bedside table and shelf, none over the pillows',
      s: 'Over the desk and the AC wall: a downlight lights the desk',
      w: 'The wall sprinkler is on this wall, by the TV',
      n: 'The wardrobe already runs to the slab (9\'6" loft + 1" filler), and its loft shutters would hit a band',
    },
    cove: true,
    lights: [
      { id: 'D1', k: 'down', x: 1166.5, y: 140, label: 'Bedside downlight, north', note: 'Over the floating shelf, not over the pillow' },
      { id: 'D2', k: 'down', x: 1166.5, y: 376, label: 'Bedside downlight, south', note: 'Over the side table, not over the pillow' },
      { id: 'D3', k: 'down', x: 1120, y: 453, label: 'Desk downlight', note: 'Beside the AC, over the desk' },
      { id: 'D4', k: 'down', x: 930, y: 453, label: 'Downlight by the door' },
    ],
    raft: { rect: [1010, 175, 95, 165], label: 'over the bed' },
    notes: [
      'The wardrobe stays exactly as drawn: the ceiling starts at its front face.',
      'TV wall (west) has no band: the TV back-light (point 32) gives the soft light there.',
    ],
  },

  'drawing': {
    room: 'drawing',
    title: 'U-shaped band on the north, west and south · cove light · the centre stays at 9\'7"',
    drop: 150,
    band: { n: 610, w: 610, s: 610 },
    why: {
      n: 'Over the main door: a downlight for the entry',
      w: 'Over the sofa: a reading light behind it, and the AC stays under the band',
      s: 'A bulkhead where the drawing room meets the dining: it separates the two ceilings',
      e: 'The wall sprinkler is on the TV wall',
    },
    cove: true,
    lights: [
      { id: 'D1', k: 'down', x: 660, y: 62.5, label: 'North-wall downlight' },
      { id: 'D2', k: 'down', x: 805, y: 62.5, label: 'Entry downlight', note: 'Over the main door' },
      { id: 'D3', k: 'down', x: 567.5, y: 300, label: 'Reading light behind the sofa', note: 'Kept clear of the AC' },
      { id: 'D4', k: 'down', x: 650, y: 354, label: 'Bulkhead downlight' },
      { id: 'D5', k: 'down', x: 790, y: 354, label: 'Bulkhead downlight' },
    ],
    raft: { rect: [630, 125, 85, 165], label: 'over the sofa and coffee table' },
    notes: [
      'The TV wall has no band: the glass display\'s LED and the wall light by the TV light it instead.',
    ],
  },

  'dining': {
    room: 'dining',
    title: 'One band along the east side, facing the pooja unit · cove light · the rest stays at 9\'7"',
    drop: 150,
    band: { e: 610 },
    why: {
      e: 'Along the passage to Bedroom 3 and the kitchen: a spot on the pooja unit and downlights at both doors',
      n: 'Not needed: the drawing room\'s bulkhead closes this side',
      s: 'Not needed: the living room\'s bulkhead closes this side',
      w: 'The sprinkler is on this wall, by the toilets',
    },
    cove: true,
    lights: [
      { id: 'D1', k: 'down', x: 842.5, y: 440, label: 'Downlight at the Bedroom 3 door' },
      { id: 'S1', k: 'spot', x: 842.5, y: 575, label: 'Spot on the pooja unit', note: 'Tilted east, onto the idol niche' },
      { id: 'D2', k: 'down', x: 842.5, y: 685, label: 'Downlight at the kitchen door' },
      { id: 'C1', k: 'surface', x: 544.4, y: 547.6, label: 'Ceiling light 21 (west)', note: 'Existing point: slim surface panel over the wash-basin side' },
      { id: 'C2', k: 'surface', x: 784.4, y: 547.6, label: 'Ceiling light 21 (east)', note: 'Existing point: slim surface panel' },
    ],
    raft: { rect: [590, 490, 170, 120], label: 'over the dining table' },
    notes: [
      'The dining table sits under the fan, so there\'s no pendant over it.',
      'Drawing, dining and living read as three ceilings: the 9\'7" centres are split by 9\'1" bulkheads.',
    ],
  },

  'living': {
    room: 'living',
    title: 'U-shaped band on the north, west and south · cove light · the centre stays at 9\'7"',
    drop: 150,
    band: { n: 455, w: 610, s: 305 },
    why: {
      n: 'A 1\'6" bulkhead where the living meets the dining',
      w: 'Over the sofa: downlights at both ends, clear of the AC',
      s: 'A 1\'0" curtain pocket for the full-height curtains to the sit-out',
      e: 'The sprinkler is on this wall, over the crockery unit',
    },
    cove: true,
    lights: [
      { id: 'D1', k: 'down', x: 650, y: 733.5, label: 'Bulkhead downlight' },
      { id: 'D2', k: 'down', x: 790, y: 733.5, label: 'Bulkhead downlight' },
      { id: 'D3', k: 'down', x: 567.5, y: 780, label: 'Sofa downlight, north end', note: 'Kept clear of the AC' },
      { id: 'D4', k: 'down', x: 567.5, y: 950, label: 'Sofa downlight, south end' },
      { id: 'X1', k: 'cap', x: 605, y: 824, label: 'Ceiling light 22 (west)', note: 'Sits on the band\'s edge: cap it, its circuit feeds the cove and downlights' },
      { id: 'X2', k: 'cap', x: 805, y: 824, label: 'Ceiling light 22 (east)', note: 'Cap it: the cove and downlights replace it' },
    ],
    raft: { rect: [630, 787, 110, 105], label: 'over the seating' },
    notes: [
      'The south band is narrow (1\'0") so it doesn\'t crowd the smoke detector.',
      'The curtain track goes inside the south band\'s pocket, so the curtains hang straight from the ceiling.',
    ],
  },

  'kitchen': {
    room: 'kitchen',
    title: 'L-shaped band over the east and south counters · no cove · the centre stays at 9\'7"',
    drop: 150,
    band: { e: 610, s: 610 },
    why: {
      e: 'Over the hob counter: hides the chimney duct on its way to the wall sleeve',
      s: 'Over the sink counter: a downlight over the sink',
      n: 'The fridge and tall pantry run high on this wall',
      w: 'The sprinkler is on this wall',
    },
    cove: false,
    lights: [
      { id: 'D1', k: 'down', x: 1151.5, y: 712, label: 'Counter downlight, north', note: '450 mm off the wall, so the wall cabinets don\'t block it' },
      { id: 'D2', k: 'down', x: 1151.5, y: 880, label: 'Counter downlight, south', note: 'Clear of the chimney hood' },
      { id: 'D3', k: 'down', x: 1040, y: 889, label: 'Sink downlight', note: '450 mm off the wall' },
    ],
    noRaft: 'A floating panel\'s open top collects grease and dust over the hob.',
    notes: [
      'Use moisture-resistant (MR, green) gypsum board in the kitchen.',
      'No cove here: an open cove collects grease and dust over the hob.',
      'Leave a 2\'×2\' access panel in the band where the chimney duct bends.',
      'Under-cabinet LED strips give the counter light; the downlights fill in.',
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
  const r = Math.min(CORNER_MM / 10, w / 2, h / 2)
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
  const bandCove = d.cove ? ceilingEdgeRuns(plan, d).reduce((t, r) => t + polyLength(r), 0) : 0
  const raftCove = raft.length ? polyLength(raft, true) : 0
  const coveFt = ((bandCove + raftCove) * 10) / 304.8
  const downlights = d.lights.filter(l => l.k === 'down' || l.k === 'spot').length
  return { bandSqft: Math.round(bandSqft), raftSqft: Math.round(raftSqft), slabSqft: Math.round(slabSqft), coveFt: Math.round(coveFt), downlights }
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
    if (dist === 0) out.push({ level: 'warn', title: `${name} is under the band`, text: 'It has to come down onto the band: ask the fire alarm contractor to extend its wiring before the board is closed.' })
    else if (dist < 30) out.push({ level: 'warn', title: `${name} is close to the band`, text: `Only ${mmText(dist)} from the band's edge. Keep it at least 1'0" (300 mm) away so smoke isn't held back by the step.` })
    else out.push({ level: 'ok', title: `${name} stays where it is`, text: `On the slab, ${mmText(dist)} from the nearest band or floating panel. No shifting needed.` })
  }

  // sprinklers: the band must not run along their wall
  for (const f of plan.firefighting?.points ?? []) {
    if (f.room !== d.room || f.k !== 'sprinkler' || !f.side) continue
    if (d.band[f.side]) out.push({ level: 'warn', title: 'Band runs along the sprinkler wall', text: 'The fire contractor will have to lower the head below the band, at about ₹5,000–6,000 a head.' })
    else out.push({ level: 'ok', title: 'Sprinkler stays where it is', text: `No band on the ${SIDE_NAME[f.side].toLowerCase()} wall, so the head keeps its height and its spray isn't blocked. Ask the building's fire contractor to confirm the band on the other walls is fine for its throw.` })
  }

  // split ACs: under a band, the unit needs space above it
  for (const a of plan.ac?.points ?? []) {
    if (a.room !== d.room || a.k !== 'ac' || !a.side) continue
    if (d.band[a.side]) {
      out.push({ level: 'info', title: `${a.pt} indoor unit sits under the band`, text: `Mount it with its top at ${mmFtIn(under - AC_GAP_MM)} or lower: ${mmFtIn(AC_GAP_MM)} below the band's underside (${mmFtIn(under)}) so it can draw air in.` })
    }
    else {
      out.push({ level: 'ok', title: `${a.pt} indoor unit has no band over it`, text: `Mount it with its top at least ${mmFtIn(AC_GAP_MM)} below the slab, at ${mmFtIn(SLAB_MM - AC_GAP_MM)} or lower.` })
    }
  }

  // fans: lights inside the sweep flicker as the blades pass under them
  const sweep = W(FAN_SWEEP_MM / 2 + 150)
  for (const e of plan.elec?.points ?? []) {
    if (e.room !== d.room || e.k !== 'fan') continue
    const near = d.lights.filter(l => l.k !== 'cap' && Math.hypot(l.x - e.x, l.y - e.y) < sweep)
    if (near.length) out.push({ level: 'warn', title: `Light${near.length > 1 ? 's' : ''} inside fan ${e.pt}'s sweep`, text: `${near.map(l => l.id).join(', ')} will flicker as the blades pass under ${near.length > 1 ? 'them' : 'it'}. Move ${near.length > 1 ? 'them' : 'it'} at least ${mmFtIn(FAN_SWEEP_MM / 2 + 150)} from the fan's centre.` })
    else if (!inRaft(d, e.x, e.y)) out.push({ level: 'ok', title: `Fan ${e.pt} stays on the slab`, text: `It hangs from the existing slab hook with its usual downrod, and no light is inside its sweep.` })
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
