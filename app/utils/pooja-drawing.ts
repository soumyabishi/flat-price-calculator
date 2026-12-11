// The pooja unit (alcove off the dining) as data: every part with its geometry in each view, plus
// the dimensions and height marks the carpenter needs.
// Front, section and door views: x from the north wall / alcove line, y up from the floor.
// Plan: x east from the alcove line (depth), y south from the north wall. All mm.
import type { DrawingDim, DrawingModel, DrawingPart, DrawingPrim, DrawingView } from '~/types/drawing'

const CEIL = 2921 // 9'7"
const W = 1520 // alcove clear width, wall to wall
const ALC_D = 700 // alcove depth, alcove line to toilet wall
const SETBACK = 100 // unit front 4" behind the alcove line
const D = 450 // unit depth incl. doors
const T = 18 // carcass board
const DOOR_T = 22
const CARC_D = D - DOOR_T // 428
const BACK = 12
const SIDE = 432
const CEN = 584
const PLINTH = 102
const PLINTH_REC = 75
const PLATFORM = 838 // stone top
const STONE = 25
const CANOPY = 1397 // underside of the canopy shelf
const SH2 = 1753 // centre shelf tops
const SH3 = 2057
const MAIN = 2286 // unit top / loft bottom
const LOFT = 2896 // loft top at 9'6"; 1" filler to the ceiling
const GAPD = 3 // shutter gaps
const WALL = 150 // wall thickness drawn

const X = {
  p0: [0, T], b1: [T, T + SIDE], p1: [T + SIDE, 2 * T + SIDE], c: [2 * T + SIDE, 2 * T + SIDE + CEN],
  p2: [2 * T + SIDE + CEN, 3 * T + SIDE + CEN], b2: [3 * T + SIDE + CEN, 3 * T + 2 * SIDE + CEN], p3: [W - T, W],
} as const
const [CX0, CX1] = X.c

const DOOR_W = 455
const DOOR_Y0 = PLINTH + GAPD
const DOOR_Y1 = MAIN - GAPD
const DOOR_H = DOOR_Y1 - DOOR_Y0
const DL: [number, number] = [2, 2 + DOOR_W]
const DR: [number, number] = [W - 2 - DOOR_W, W - 2]
const STILE = 64
const JALI_Y0 = 991
const JALI_Y1 = 1448
const JCOLS = 4
const JROWS = 5
const MULL = 18

const SIDE_SHELVES = [457, 813, 1219, 1600, 1981] // tops; 813 is fixed
const DRAWERS: [number, number][] = [[PLINTH + GAPD, 456], [459, PLATFORM - STONE - GAPD]]
const LOFT_SHUTTERS: [number, number][] = [[2, 457], [460, 1060], [1063, 1518]]

// plan / section depths
const C0 = SETBACK + DOOR_T // carcass front, 122
const BACK_X = SETBACK + D // back of the unit, 550
const ACR = BACK_X - BACK - 25 - 6 // acrylic face, 507

const rect = (x: number, y: number, w: number, h: number, o: Partial<DrawingPrim> = {}): DrawingPrim => ({ t: 'rect', x, y, w, h, fill: 'wood', ...o } as DrawingPrim)
const text = (x: number, y: number, s: string, o: Partial<Extract<DrawingPrim, { t: 'text' }>> = {}): DrawingPrim => ({ t: 'text', x, y, text: s, ...o })

// one fluted-glass door with its jali band, in elevation coordinates
function door(a: number, b: number, hingeRight: boolean): DrawingPrim[] {
  const out: DrawingPrim[] = [rect(a, DOOR_Y0, b - a, DOOR_H, { fill: 'wood2', sw: 1.6 })]
  const gx0 = a + STILE
  const gx1 = b - STILE
  out.push(rect(gx0, JALI_Y1, gx1 - gx0, DOOR_Y1 - STILE - JALI_Y1, { fill: 'fluted', sw: 1 }))
  out.push(rect(gx0, DOOR_Y0 + STILE, gx1 - gx0, JALI_Y0 - DOOR_Y0 - STILE, { fill: 'fluted', sw: 1 }))
  const jw = gx1 - gx0
  const jh = JALI_Y1 - JALI_Y0
  const ow = (jw - (JCOLS - 1) * MULL) / JCOLS
  const oh = (jh - (JROWS + 1) * MULL) / JROWS
  for (let r = 0; r < JROWS; r++) {
    for (let c = 0; c < JCOLS; c++) {
      const ox = gx0 + c * (ow + MULL)
      const top = JALI_Y1 - MULL - r * (oh + MULL)
      out.push(rect(ox, top - oh, ow, oh, { fill: 'jali', sw: 0.8 }))
      if ((r + c) % 2 === 0) {
        const bx = ox + ow / 2
        out.push({ t: 'line', x1: bx, y1: top, x2: bx, y2: top - 10, stroke: 'brass', sw: 0.8 })
        out.push({ t: 'poly', pts: [[bx - 13, top - 46], [bx, top - 10], [bx + 13, top - 46]], fill: 'brass', stroke: 'brass', sw: 0.6 })
      }
    }
  }
  const hx = hingeRight ? b - 8 : a + 8
  for (const hy of hingeHeights()) out.push(rect(hx - 7, DOOR_Y0 + hy - 22, 14, 44, { fill: 'metal', sw: 0.8 }))
  const kx = hingeRight ? a + 32 : b - 32
  out.push({ t: 'circle', x: kx, y: (JALI_Y0 + JALI_Y1) / 2, r: 15, fill: 'brass', stroke: 'ink', sw: 0.8 })
  return out
}
// hinge centres from the door bottom: 100 from each end, the middle two evenly between
function hingeHeights() {
  const step = (DOOR_H - 200) / 3
  return [100, 100 + step, 100 + 2 * step, DOOR_H - 100].map(Math.round)
}

// walls, floor and ceiling around an elevation
function elevationShell(): DrawingPrim[] {
  return [
    rect(-120, 0, 120, CEIL + 60, { fill: 'hatch', stroke: 'none' }),
    rect(W, 0, 120, CEIL + 60, { fill: 'hatch', stroke: 'none' }),
    rect(-120, CEIL, W + 240, 60, { fill: 'hatch', stroke: 'none' }),
    { t: 'line', x1: -300, y1: 0, x2: W + 300, y2: 0, stroke: 'ink', sw: 2.4 },
    { t: 'line', x1: 0, y1: CEIL, x2: W, y2: CEIL, stroke: 'ink', sw: 2 },
    text(-300, -70, 'FLOOR', { anchor: 'start', weight: 700, size: 40 }),
    text(-60, 1500, 'N wall', { rotate: -90, tone: 'grey', size: 38 }),
    text(W + 60, 1500, 'S wall', { rotate: -90, tone: 'grey', size: 38 }),
  ]
}

const front: DrawingView = {
  id: 'front',
  short: 'Front',
  title: 'Front elevation',
  caption: 'Looking east from the dining, north wall on the left. Switch the doors off to see the carcass, every shelf height and the drawers. Shelf heights are to the top of the shelf.',
  hasFronts: true,
  frame: { x0: -420, x1: 2700, y0: -470, y1: CEIL + 260 },
  decor: [
    ...elevationShell(),
    text(W / 2, CEIL + 20, 'ceiling — measure on site', { tone: 'grey', size: 36 }),
    text(W / 2, (MAIN + LOFT) / 2 - 15, 'LOFT — 3 push-to-open shutters', { weight: 600, when: 'closed' }),
    text(W / 2, (MAIN + LOFT) / 2 + 10, 'LOFT — puja stock, spare lamps', { weight: 600, when: 'open' }),
    text((DL[0] + DL[1]) / 2, 1880, 'fluted glass', { tone: 'grey', size: 36, when: 'closed' }),
    text((DR[0] + DR[1]) / 2, 1880, 'fluted glass', { tone: 'grey', size: 36, when: 'closed' }),
    text((X.b1[0] + X.b1[1]) / 2, 2150, 'side bay', { weight: 600, size: 38, when: 'open' }),
    text((X.b2[0] + X.b2[1]) / 2, 2150, 'side bay', { weight: 600, size: 38, when: 'open' }),
    text((X.b1[0] + X.b1[1]) / 2, 1420, 'adjustable · 32 mm pins', { tone: 'grey', size: 30, when: 'open' }),
    text((X.b2[0] + X.b2[1]) / 2, 1420, 'adjustable · 32 mm pins', { tone: 'grey', size: 30, when: 'open' }),
    text((CX0 + CX1) / 2, 1130, 'backlit panel', { tone: 'brass', size: 34 }),
    text((CX0 + CX1) / 2, 1085, '(warm LED)', { tone: 'brass', size: 34 }),
    text((CX0 + CX1) / 2, 270, 'drawer 1', { size: 34, when: 'open' }),
    text((CX0 + CX1) / 2, 620, 'drawer 2', { size: 34, when: 'open' }),
    text(W / 2, PLINTH / 2 - 12, 'plinth — recessed 3"', { tone: 'onDark', size: 30 }),
  ],
  dims: [
    { dir: 'h', a: 0, b: W, at: -190, ext: 0, post: ' wall to wall — measure on site', size: 46 },
    { dir: 'h', a: DL[0], b: DL[1], at: -350, pre: 'door ', size: 38, when: 'closed' },
    { dir: 'h', a: CX0, b: CX1, at: -350, pre: 'niche ', post: ' clear', size: 38 },
    { dir: 'h', a: DR[0], b: DR[1], at: -350, pre: 'door ', size: 38, when: 'closed' },
    { dir: 'h', a: X.b1[0], b: X.b1[1], at: -350, pre: 'bay ', size: 38, when: 'open' },
    { dir: 'h', a: X.b2[0], b: X.b2[1], at: -350, pre: 'bay ', size: 38, when: 'open' },
    { dir: 'v', a: DOOR_Y0, b: DOOR_Y1, at: -150, ext: 0, pre: 'door ', size: 38, when: 'closed' },
    // side-bay clear gaps between shelves
    ...sideGaps(),
  ],
  ladder: {
    x: W + 320,
    marks: [
      { mm: CEIL, label: 'ceiling' },
      { mm: LOFT, label: 'loft top' },
      { mm: MAIN, label: 'unit top / loft floor' },
      { mm: SH3, label: 'centre shelf', when: 'open' },
      { mm: SIDE_SHELVES[4]!, label: 'side shelf', when: 'open' },
      { mm: SH2, label: 'centre shelf', when: 'open' },
      { mm: SIDE_SHELVES[3]!, label: 'side shelf', when: 'open' },
      { mm: JALI_Y1, label: 'jali top', when: 'closed' },
      { mm: CANOPY + T, label: 'canopy top', when: 'open' },
      { mm: CANOPY, label: 'canopy + spots', when: 'closed' },
      { mm: SIDE_SHELVES[2]!, label: 'side shelf', when: 'open' },
      { mm: JALI_Y0, label: 'jali bottom', when: 'closed' },
      { mm: PLATFORM, label: 'stone top' },
      { mm: SIDE_SHELVES[1]!, label: 'fixed side shelf', when: 'open' },
      { mm: 459, label: 'drawer split', when: 'closed' },
      { mm: SIDE_SHELVES[0]!, label: 'side shelf', when: 'open' },
      { mm: PLINTH + T, label: 'bottom board', when: 'open' },
      { mm: PLINTH, label: 'plinth', when: 'closed' },
      { mm: 0, label: 'floor' },
    ],
  },
}

function sideGaps(): DrawingDim[] {
  const tops = [PLINTH + T, ...SIDE_SHELVES, MAIN - T]
  const out: DrawingDim[] = []
  for (let i = 0; i < tops.length - 1; i++) {
    const a = tops[i]!
    const b = i === tops.length - 2 ? tops[i + 1]! : tops[i + 1]! - T
    out.push({ dir: 'v', a, b, at: -150, ext: 0, size: 32, when: 'open' })
  }
  return out
}

const plan: DrawingView = {
  id: 'plan',
  short: 'Plan',
  title: 'Plan — top view, cut at 3\'6"',
  caption: 'North up, the dining on the left. The unit sits 4" behind the alcove line with a 6" air gap to the Toilet 3 wall for wiring — nothing is fixed into that wall. Doors swing into the dining.',
  yDown: true,
  frame: { x0: -480, x1: ALC_D + WALL + 560, y0: -440, y1: W + WALL + 480 },
  decor: [
    rect(-250, -WALL, ALC_D + 250 + WALL, WALL, { fill: 'hatch', sw: 1 }),
    rect(-250, W, ALC_D + 250 + WALL, WALL, { fill: 'hatch', sw: 1 }),
    rect(ALC_D, -WALL, WALL, W + 2 * WALL, { fill: 'hatch', sw: 1 }),
    text(ALC_D + WALL / 2, W / 2, 'TOILET 3 WALL — do not drill', { rotate: 90, weight: 700, size: 34 }),
    text(ALC_D / 2, -WALL / 2 + 12, 'NORTH WALL', { weight: 600, size: 32 }),
    text(ALC_D / 2, W + WALL / 2 + 12, 'SOUTH WALL', { weight: 600, size: 32 }),
    { t: 'line', x1: 0, y1: -WALL, x2: 0, y2: W + WALL, stroke: 'grey', sw: 1, dash: true },
    text(-20, -WALL - 20, 'alcove line', { anchor: 'end', tone: 'grey', size: 32 }),
    text(-300, W / 2, 'DINING', { rotate: -90, tone: 'grey', weight: 700, size: 56 }),
    rect(BACK_X, 0, ALC_D - BACK_X, W, { fill: 'gap', stroke: 'gap', dash: true, sw: 1 }),
    text(BACK_X + (ALC_D - BACK_X) / 2, W / 2, '6" air gap — wiring chase', { rotate: 90, tone: 'gap', size: 32 }),
    rect(C0, 0, CARC_D, W, { fill: 'back', sw: 1.4 }),
    text(C0 + CARC_D / 2, (X.b1[0] + X.b1[1]) / 2, 'side bay', { size: 34 }),
    text(C0 + CARC_D / 2, (X.b2[0] + X.b2[1]) / 2, 'side bay', { size: 34 }),
    text(C0 + CARC_D / 2, (CX0 + CX1) / 2 - 10, 'niche — stone', { weight: 600, size: 34 }),
    text(C0 + CARC_D / 2, (CX0 + CX1) / 2 + 35, 'platform 2\'9"', { tone: 'grey', size: 30 }),
    text(-60, W + WALL + 70, 'N2 switch board + socket (dining wall)', { tone: 'gap', size: 28, anchor: 'start' }),
    // section A–A through the niche
    { t: 'line', x1: -200, y1: (CX0 + CX1) / 2, x2: ALC_D + WALL + 60, y2: (CX0 + CX1) / 2, stroke: 'red', sw: 1, dash: true },
    text(-215, (CX0 + CX1) / 2 + 16, 'A', { anchor: 'end', tone: 'red', weight: 700, size: 48 }),
    text(ALC_D + WALL + 75, (CX0 + CX1) / 2 + 16, 'A', { anchor: 'start', tone: 'red', weight: 700, size: 48 }),
    // north arrow
    { t: 'poly', pts: [[ALC_D + WALL + 380, -380], [ALC_D + WALL + 410, -270], [ALC_D + WALL + 380, -290], [ALC_D + WALL + 350, -270]], fill: 'none', stroke: 'ink', sw: 1.4 },
    text(ALC_D + WALL + 380, -215, 'N', { weight: 700, size: 44 }),
  ],
  dims: [
    { dir: 'h', a: 0, b: ALC_D, at: -WALL - 110, pre: 'alcove ', size: 38 },
    { dir: 'h', a: 0, b: SETBACK, at: W + WALL + 150, ext: W + WALL, side: 'after', size: 32 },
    { dir: 'h', a: SETBACK, b: BACK_X, at: W + WALL + 150, ext: W + WALL, side: 'after', pre: 'unit ', size: 32 },
    { dir: 'h', a: BACK_X, b: ALC_D, at: W + WALL + 150, ext: W + WALL, side: 'after', size: 32 },
    { dir: 'h', a: SETBACK, b: C0, at: W + WALL + 400, side: 'after', pre: 'door ', size: 28 },
    { dir: 'h', a: C0, b: BACK_X, at: W + WALL + 290, side: 'after', pre: 'carcass ', post: ' incl. 12 back', size: 28 },
    { dir: 'v', a: 0, b: W, at: ALC_D + WALL + 290, side: 'after', post: ' wall to wall', size: 40 },
    { dir: 'v', a: X.b1[0], b: X.b1[1], at: ALC_D + WALL + 120, side: 'after', size: 30 },
    { dir: 'v', a: CX0, b: CX1, at: ALC_D + WALL + 120, side: 'after', size: 30 },
    { dir: 'v', a: X.b2[0], b: X.b2[1], at: ALC_D + WALL + 120, side: 'after', size: 30 },
  ],
}

const section: DrawingView = {
  id: 'section',
  short: 'Section A–A',
  title: 'Section A–A — side view through the niche',
  caption: 'Looking north: dining on the left, toilet wall on the right. Shelf depths, the stone platform with its nosing, the backlight build-up, drawer boxes and the loft.',
  frame: { x0: -560, x1: ALC_D + WALL + 900, y0: -360, y1: CEIL + 330 },
  decor: [
    { t: 'line', x1: -400, y1: 0, x2: ALC_D + 300, y2: 0, stroke: 'ink', sw: 2.4 },
    text(-400, -70, 'FLOOR', { anchor: 'start', weight: 700, size: 40 }),
    rect(-400, CEIL, ALC_D + 400 + WALL, 60, { fill: 'hatch', stroke: 'none' }),
    rect(ALC_D, 0, WALL, CEIL, { fill: 'hatch', sw: 1 }),
    text(ALC_D + WALL / 2, 1500, 'TOILET 3 WALL', { rotate: 90, weight: 700, size: 34 }),
    { t: 'line', x1: 0, y1: 0, x2: 0, y2: CEIL, stroke: 'grey', sw: 1, dash: true },
    text(-20, CEIL - 60, 'alcove line', { anchor: 'end', tone: 'grey', size: 32 }),
    text(-300, 1700, 'DINING', { tone: 'grey', weight: 700, size: 56 }),
    rect(BACK_X, 0, ALC_D - BACK_X, LOFT, { fill: 'gap', stroke: 'gap', dash: true, sw: 1 }),
    text(BACK_X + (ALC_D - BACK_X) / 2, 1900, 'air gap 6" · wiring', { rotate: 90, tone: 'gap', size: 30 }),
    text(C0 + 175, 480, 'drawer box 350 deep', { tone: 'grey', size: 28 }),
    text(SETBACK - 15, 1900, 'door beyond', { anchor: 'end', tone: 'grey', size: 30 }),
  ],
  dims: [
    { dir: 'h', a: 0, b: SETBACK, at: CEIL + 130, size: 32 },
    { dir: 'h', a: SETBACK, b: BACK_X, at: CEIL + 130, pre: 'unit ', size: 32 },
    { dir: 'h', a: BACK_X, b: ALC_D, at: CEIL + 130, size: 32 },
    { dir: 'h', a: 0, b: ALC_D, at: CEIL + 250, pre: 'alcove ', size: 36 },
    { dir: 'h', a: C0, b: BACK_X - BACK, at: -150, ext: 0, side: 'after', pre: 'shelf depth ', size: 32 },
    { dir: 'h', a: C0, b: C0 + PLINTH_REC, at: -290, side: 'after', post: ' recess', size: 28 },
    { dir: 'h', a: SETBACK + 3, b: ACR, at: 1120, pre: 'idol depth ', size: 30 },
    { dir: 'v', a: PLATFORM, b: CANOPY, at: -170, ext: C0, pre: 'idol bay ', post: ' clear', size: 34 },
  ],
  ladder: {
    x: ALC_D + WALL + 140,
    marks: [
      { mm: CEIL, label: 'ceiling' },
      { mm: LOFT, label: 'loft top' },
      { mm: MAIN, label: 'unit top' },
      { mm: SH3, label: 'shelf' },
      { mm: SH2, label: 'shelf' },
      { mm: CANOPY, label: 'canopy underside' },
      { mm: PLATFORM, label: 'stone top' },
      { mm: PLINTH, label: 'plinth' },
      { mm: 0, label: 'floor' },
    ],
  },
}

const hinges = hingeHeights()
const doorView: DrawingView = {
  id: 'door',
  short: 'Door',
  title: 'Door detail — make 2, mirror-handed',
  caption: 'Left door shown; it hinges on its right edge, the right door on its left. Frame 64 mm stiles and rails, 22 thick. Jali: 18 mm mullions, openings about 68 × 70 mm, a brass bell in alternate openings. Glass 5 mm fluted, toughened, flutes vertical, beaded from inside.',
  frame: { x0: -330, x1: 1250, y0: DOOR_Y0 - 300, y1: DOOR_Y1 + 230 },
  decor: [
    ...hinges.map(h => ({ t: 'line', x1: DL[1], y1: DOOR_Y0 + h, x2: DL[1] + 300, y2: DOOR_Y0 + h, stroke: 'grey', sw: 0.8, dash: true }) as DrawingPrim),
    ...hinges.map(h => text(DL[1] + 315, DOOR_Y0 + h - 12, `hinge — ${h} from door bottom`, { anchor: 'start', size: 38 })),
    text(DL[0] + 32, (JALI_Y0 + JALI_Y1) / 2 - 60, 'knob', { size: 28, tone: 'grey' }),
  ],
  dims: [
    { dir: 'h', a: DL[0], b: DL[1], at: DOOR_Y1 + 100, size: 40 },
    { dir: 'v', a: DOOR_Y0, b: DOOR_Y1, at: DL[0] - 150, ext: DL[0], size: 40 },
    { dir: 'h', a: DL[0], b: DL[0] + STILE, at: DOOR_Y0 - 120, ext: DOOR_Y0, side: 'after', size: 28 },
    { dir: 'h', a: DL[0] + STILE, b: DL[1] - STILE, at: DOOR_Y0 - 120, ext: DOOR_Y0, side: 'after', pre: 'glass ', post: ' visible', size: 28 },
    { dir: 'v', a: DOOR_Y1 - STILE, b: DOOR_Y1, at: DL[1] + 90, ext: DL[1], side: 'after', size: 26 },
    { dir: 'v', a: JALI_Y1, b: DOOR_Y1 - STILE, at: DL[1] + 90, ext: DL[1], side: 'after', pre: 'upper glass ', size: 30 },
    { dir: 'v', a: JALI_Y0, b: JALI_Y1, at: DL[1] + 90, ext: DL[1], side: 'after', pre: 'jali ', size: 30 },
    { dir: 'v', a: DOOR_Y0 + STILE, b: JALI_Y0, at: DL[1] + 90, ext: DL[1], side: 'after', pre: 'lower glass ', size: 30 },
    { dir: 'v', a: DOOR_Y0, b: DOOR_Y0 + STILE, at: DL[1] + 90, ext: DL[1], side: 'after', size: 26 },
  ],
}

// ---------------------------------------------------------------- parts, in drawing order (back to front)
const both = (k: 'p0' | 'p1' | 'p2' | 'p3', y: number, h: number) => rect(X[k][0], y, T, h, { fill: 'wood3', sw: 1 })
const sectionBoard = (y: number) => rect(C0, y, BACK_X - BACK - C0, T, { fill: 'wood3', sw: 1 })

const parts: DrawingPart[] = [
  {
    id: 'back', name: 'Back panel', cut: 'back', group: 'carcass',
    note: 'Between the end panels, teak veneer inside. Fit after the electrician has run the LED wires through the gap.',
    views: {
      front: [rect(0, PLINTH, W, LOFT - PLINTH, { fill: 'back', sw: 1 })],
      plan: [rect(BACK_X - BACK, T, BACK, W - 2 * T, { fill: 'wood3', sw: 1 })],
      section: [rect(BACK_X - BACK, PLINTH, BACK, LOFT - PLINTH, { fill: 'wood3', sw: 1 })],
    },
  },
  {
    id: 'plinth', name: 'Plinth', cut: 'plinth', group: 'finish',
    note: '4" high, set back 3" from the carcass front, dark polish.',
    views: {
      front: [rect(0, 0, W, PLINTH, { fill: 'plinth', sw: 1 })],
      section: [rect(C0 + PLINTH_REC, 0, BACK_X - C0 - PLINTH_REC, PLINTH, { fill: 'plinth', sw: 1 })],
    },
  },
  {
    id: 'filler', name: 'Ceiling filler', cut: 'filler', group: 'finish',
    note: 'Scribed on site to the ceiling; at the top it also closes the 6" gap behind.',
    views: {
      front: [rect(0, LOFT, W, CEIL - LOFT, { fill: 'wood3', sw: 1 })],
      section: [rect(SETBACK, LOFT, ALC_D - SETBACK, CEIL - LOFT, { fill: 'wood3', sw: 1 })],
    },
  },
  {
    id: 'diffuser', name: 'Backlight diffuser', cut: 'diffuser', group: 'inside',
    note: '6 mm opal acrylic in a 25 mm frame, LED strips on the back panel behind it.',
    views: {
      front: [rect(CX0 + 30, PLATFORM + 20, CEN - 60, CANOPY - PLATFORM - 40, { fill: 'light', stroke: 'brass', sw: 1 })],
      section: [rect(ACR, PLATFORM, 6, CANOPY - PLATFORM, { fill: 'light', stroke: 'brass', sw: 1 })],
    },
  },
  {
    id: 'end', name: 'End panels (N + S)', cut: 'end', group: 'carcass',
    note: 'Full height plinth to loft top, teak veneer outside. 4 anchors each into the alcove walls.',
    views: {
      front: [both('p0', PLINTH, LOFT - PLINTH), both('p3', PLINTH, LOFT - PLINTH)],
      plan: [rect(C0, X.p0[0], CARC_D, T, { fill: 'wood3', sw: 1 }), rect(C0, X.p3[0], CARC_D, T, { fill: 'wood3', sw: 1 })],
    },
  },
  {
    id: 'part-main', name: 'Partitions, main unit', cut: 'part-main', group: 'carcass',
    note: 'Between the bottom board and the unit top, either side of the niche.',
    views: {
      front: [both('p1', PLINTH + T, MAIN - T - PLINTH - T), both('p2', PLINTH + T, MAIN - T - PLINTH - T)],
      plan: [rect(C0, X.p1[0], CARC_D - BACK, T, { fill: 'wood3', sw: 1 }), rect(C0, X.p2[0], CARC_D - BACK, T, { fill: 'wood3', sw: 1 })],
    },
  },
  {
    id: 'part-loft', name: 'Partitions, loft', cut: 'part-loft', group: 'carcass',
    views: { front: [both('p1', MAIN, LOFT - T - MAIN), both('p2', MAIN, LOFT - T - MAIN)] },
  },
  {
    id: 'bottom', name: 'Bottom board (on plinth)', cut: 'bottom', group: 'carcass',
    views: { front: [rect(T, PLINTH, W - 2 * T, T, { fill: 'wood3', sw: 1 })], section: [sectionBoard(PLINTH)] },
  },
  {
    id: 'unit-top', name: 'Unit top / loft floor', cut: 'unit-top', group: 'carcass',
    views: { front: [rect(T, MAIN - T, W - 2 * T, T, { fill: 'wood3', sw: 1 })], section: [sectionBoard(MAIN - T)] },
  },
  {
    id: 'loft-top', name: 'Loft top', cut: 'loft-top', group: 'carcass',
    views: { front: [rect(T, LOFT - T, W - 2 * T, T, { fill: 'wood3', sw: 1 })], section: [sectionBoard(LOFT - T)] },
  },
  {
    id: 'side-shelves', name: 'Side-bay shelves', cut: 'side-shelves', group: 'inside',
    note: 'Five a side. The 2\'8" one is fixed; the rest sit on brass pins in 32 mm line-boring.',
    views: {
      front: (['b1', 'b2'] as const).flatMap(k => SIDE_SHELVES.map(h => rect(X[k][0], h - T, SIDE, T, { fill: h === 813 ? 'wood3' : 'wood', sw: 1 }))),
      plan: (['b1', 'b2'] as const).map(k => rect(C0 + 3, X[k][0], 410, SIDE, { fill: 'wood', sw: 1 })),
    },
  },
  {
    id: 'base-top', name: 'Base top under the stone', cut: 'base-top', group: 'inside',
    views: {
      front: [rect(CX0, PLATFORM - STONE - T, CEN, T, { fill: 'wood3', sw: 1 })],
      section: [sectionBoard(PLATFORM - STONE - T)],
    },
  },
  {
    id: 'niche-shelves', name: 'Canopy + niche shelves', cut: 'niche-shelves', group: 'inside',
    note: 'Canopy underside at 4\'7" with cut-outs for the two spots; the two shelves above are to their tops.',
    views: {
      front: [rect(CX0, CANOPY, CEN, T, { sw: 1 }), rect(CX0, SH2 - T, CEN, T, { sw: 1 }), rect(CX0, SH3 - T, CEN, T, { sw: 1 })],
      section: [rect(C0, CANOPY, BACK_X - BACK - C0, T, { sw: 1 }), rect(C0, SH2 - T, BACK_X - BACK - C0, T, { sw: 1 }), rect(C0, SH3 - T, BACK_X - BACK - C0, T, { sw: 1 })],
    },
  },
  {
    id: 'stone', name: 'Stone platform', cut: 'stone', group: 'finish',
    note: 'Granite or marble 25 mm, ¾" proud at the front, drip groove 25 mm from the back. Goes on after the carcass is fixed and levelled.',
    views: {
      front: [rect(CX0 - 3, PLATFORM - STONE, CEN + 6, STONE, { fill: 'stone', sw: 1.2 })],
      plan: [rect(SETBACK + 3, CX0 - 3, 438, CEN + 6, { fill: 'stone', sw: 1 })],
      section: [rect(SETBACK + 3, PLATFORM - STONE, BACK_X - BACK - SETBACK - 3, STONE, { fill: 'stone', sw: 1.2 })],
    },
  },
  {
    id: 'drawer-boxes', name: 'Drawer boxes', cut: 'drawer-boxes', group: 'inside',
    note: '12 mm ply with a 6 mm bottom, on 350 mm soft-close full-extension runners.',
    views: {
      front: DRAWERS.map(([a, b]) => rect(CX0 + 4, a + 6, CEN - 8, b - a - 12, { fill: 'back', dash: true, sw: 1, when: 'open' })),
      section: DRAWERS.map(([a, b]) => rect(C0, a + 30, 350, b - a - 60, { fill: 'none', dash: true, sw: 1 })),
    },
  },
  {
    id: 'lights', name: 'LED backlight + spots', group: 'services',
    note: '2 × 12 W warm-white strips behind the acrylic on a dimmer, 2 × 7 W warm spots in the canopy, bell-chain hook between. Wired through the 6" gap to switch board N2.',
    views: {
      front: [
        { t: 'circle', x: CX0 + 170, y: CANOPY - 8, r: 12, fill: 'spot', stroke: 'brass', sw: 1 },
        { t: 'circle', x: CX1 - 170, y: CANOPY - 8, r: 12, fill: 'spot', stroke: 'brass', sw: 1 },
        { t: 'line', x1: CX0 + 90, y1: CANOPY, x2: CX0 + 90, y2: CANOPY - 300, stroke: 'brass', sw: 1.2, dash: true },
        { t: 'poly', pts: [[CX0 + 72, CANOPY - 335], [CX0 + 90, CANOPY - 292], [CX0 + 108, CANOPY - 335]], fill: 'brass', stroke: 'brass', sw: 0.6 },
      ],
      section: [
        { t: 'circle', x: C0 + 120, y: CANOPY - 8, r: 12, fill: 'spot', stroke: 'brass', sw: 1 },
        ...[958, 1158].map(h => ({ t: 'circle', x: BACK_X - BACK - 10, y: h, r: 7, fill: 'spot', stroke: 'none' }) as DrawingPrim),
      ],
    },
  },
  {
    id: 'drawer-fronts', name: 'Drawer fronts', cut: 'drawer-fronts', group: 'fronts',
    views: {
      front: DRAWERS.flatMap(([a, b]) => [
        rect(CX0 - 2, a, CEN + 4, b - a, { fill: 'wood2', sw: 1.4 }),
        { t: 'line', x1: (CX0 + CX1) / 2 - 60, y1: (a + b) / 2, x2: (CX0 + CX1) / 2 + 60, y2: (a + b) / 2, stroke: 'brass', sw: 3 } as DrawingPrim,
      ]),
      section: DRAWERS.map(([a, b]) => rect(C0 - 20, a, 20, b - a, { fill: 'wood2', sw: 1.2 })),
    },
  },
  {
    id: 'loft-shutters', name: 'Loft shutters', cut: 'loft-shutters', group: 'fronts',
    note: 'Push-to-open latches, 2 soft-close hinges each.',
    views: {
      front: LOFT_SHUTTERS.flatMap(([a, b]) => [
        rect(a, MAIN + GAPD, b - a, LOFT - MAIN - 2 * GAPD, { fill: 'wood2', sw: 1.4 }),
        { t: 'circle', x: (a + b) / 2, y: MAIN + 70, r: 9, fill: 'brass', stroke: 'none' } as DrawingPrim,
      ]),
      section: [rect(C0 - 20, MAIN + GAPD, 20, LOFT - MAIN - 2 * GAPD, { fill: 'wood2', sw: 1.2 })],
    },
  },
  {
    id: 'doors', name: 'Doors', cut: 'doors', group: 'fronts',
    note: 'Two, mirror-handed, hinged on the niche side with 4 concealed soft-close hinges each; brass knob on the wall side at the jali.',
    views: {
      front: [...door(DL[0], DL[1], true), ...door(DR[0], DR[1], false)],
      door: door(DL[0], DL[1], true),
      plan: [DL, DR].flatMap(([a, b], i) => {
        const hinge = i === 0 ? b : a
        const free = i === 0 ? a : b
        return [
          rect(SETBACK, a, DOOR_T, b - a, { fill: 'wood2', sw: 1.2 }),
          { t: 'line', x1: SETBACK, y1: hinge, x2: SETBACK - DOOR_W, y2: hinge, stroke: 'ink', sw: 1.8 },
          { t: 'arc', x1: SETBACK, y1: free, x2: SETBACK - DOOR_W, y2: hinge, r: DOOR_W, sweep: i === 0 ? 0 : 1, fill: 'none', stroke: 'grey', sw: 1, dash: true },
          { t: 'circle', x: SETBACK, y: hinge, r: 10, fill: 'none', stroke: 'ink', sw: 1.4 },
        ] as DrawingPrim[]
      }),
      section: [rect(SETBACK, DOOR_Y0, DOOR_T, DOOR_H, { fill: 'none', stroke: 'grey', dash: true, sw: 1 })],
    },
  },
]

export const POOJA_MODEL: DrawingModel = { views: [front, plan, section, doorView], parts }
