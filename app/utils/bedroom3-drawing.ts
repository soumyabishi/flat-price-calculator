// Bedroom 3 (master) wardrobe + dresser: the north-wall run — dresser 2'0" × 1'6" + wardrobe 8'1¼" × 2'0" — as data.
// Slab 9'8", false ceiling 4" → the loft top ends flush at 9'4" and a filler runs behind it to the slab.
// Front/section/shutter views: x east from the west end of the run, y up from the floor.
// Plan: y south down from the north wall. All mm.
import type { DrawingModel, DrawingPart, DrawingPrim, DrawingView } from '~/types/drawing'

const CEIL = 2946 // 9'8" slab
const FC = 2845 // 9'4" — underside of the false ceiling
const PLINTH = 102 // 4"
const T = 18 // carcass board
const BACK = 12 // back panel board
const RUN = 3073 // 10'1" wall to wall — verify on site
const DRW_W = 610 // dresser 2'0"
const DRW_D = 457 // 1'6"
const DRW_H = 762 // 2'6" top face
const DRW_TOP_BOT = 744 // top board underside
const WA_X = DRW_W // wardrobe starts
const WA_W = RUN - WA_X // 2463 ≈ 8'1"
const BAY = WA_W / 5 // 492.6
const D = 610 // wardrobe depth incl. fronts
const SHELF_D = D - BACK - T // shelf depth 580
const PLINTH_REC = 76 // 3" set back
const MAIN_OPEN = 2420 // main top underside
const MAIN = 2438 // 8'0" — top of the main top = loft floor
const GAP = 4 // shutter gaps
const SHUT_W = BAY - 7
const SHUT_H = MAIN - PLINTH - GAP * 2
const SHUT_L = FC - MAIN - GAP * 2
const MIR_BOT = 1016 // 3'4"
const MIR_H = 915 // 3'0"
const WALL_T = 150 // wall drawn

const bx = (k: number) => WA_X + BAY * k // bay seam x, k = 0..5
const bayMid = (k: number) => bx(k) + BAY / 2

// heights
const SHOE = 203 // bay A shoe shelf top (fixed)
const TOP_SHELF = 2337 // 7'8" top shelf (fixed)
const SHELVES_A = [SHOE, 533, 838, 1143, 1448, 1753, 2057, TOP_SHELF]
const ROD_B_LO = 1118 // 3'8"
const ROD_B_HI = 1829 // 6'0"
const ROD_C = 2032 // 6'8"
const ROD_D = 1524 // 5'0"
const FIX_D = 1626 // 5'4" fixed shelf
const SHELVES_D = [FIX_D, 1930, 2235] // first fixed
const DRAWER_TOPS_E = [305, 508, 711, 914] // 8" fronts, plinth to 3'0"
const SHELVES_E = [1118, 1321, 1524, 1727, 1930, 2134, 2337]
const DRW_FRONTS = [254, 406, 558] // dresser front tops (6" each 102→558)
const DRW_BOX_H = 140
const KNOB_Y = 1422 // 4'8"
const LOFT_HINGES = [90, 310] // from shutter bottom

const rect = (x: number, y: number, w: number, h: number, o: Partial<DrawingPrim> = {}): DrawingPrim => ({ t: 'rect', x, y, w, h, fill: 'wood', ...o } as DrawingPrim)
const text = (x: number, y: number, s: string, o: Partial<Extract<DrawingPrim, { t: 'text' }>> = {}): DrawingPrim => ({ t: 'text', x, y, text: s, ...o })
const rod = (a: number, b: number, yy: number): DrawingPrim[] => [
  { t: 'line', x1: a, y1: yy, x2: b, y2: yy, stroke: 'grey', sw: 1.6, dash: true },
  { t: 'circle', x: a + 8, y: yy, r: 3, fill: 'metal' },
  { t: 'circle', x: b - 8, y: yy, r: 3, fill: 'metal' },
]

// rod line in the section: 1'5" (432) from the wall face, minus the back panel
const ROD_X = D - BACK - 432
const RODS = {
  front: [
    ...rod(bx(1) + 9, bx(2) - 9, ROD_B_LO),
    ...rod(bx(1) + 9, bx(2) - 9, ROD_B_HI),
  ],
  section: [rod(ROD_X - 14, ROD_X + 14, ROD_B_LO)[1]!, { t: 'circle', x: ROD_X, y: ROD_B_HI, r: 5, fill: 'metal' }],
}

function elevationShell(xr: number, label: string): DrawingPrim[] {
  return [
    rect(-WALL_T, 0, WALL_T, CEIL + 60, { fill: 'hatch', stroke: 'none' }),
    rect(xr, 0, WALL_T, CEIL + 60, { fill: 'hatch', stroke: 'none' }),
    rect(0, FC, xr, CEIL - FC, { fill: 'hatch', stroke: 'none' }),
    { t: 'line', x1: -300, y1: 0, x2: xr + 300, y2: 0, stroke: 'ink', sw: 2.4 },
    text(-60, -70, 'FLOOR', { anchor: 'start', weight: 700, size: 38 }),
    text(RUN / 2, FC + 120, `FALSE CEILING 4" — the loft top ends flush at 9'4" (2845)`, { tone: 'grey', size: 34 }),
    text(RUN / 2, CEIL + 130, `slab 9'8" — the filler runs behind the FC, ${label}`, { tone: 'grey', size: 32 }),
  ]
}

const hingesMain = [100, 843, 1587, 2230] // from the shutter bottom, 2.3 m tall shutter

const front: DrawingView = {
  id: 'front',
  short: 'Front',
  title: 'Front elevation',
  caption: 'The north wall run, west end on the left: dresser + mirror, then the wardrobe with 5 shutters and the loft above. Doors off to see the bays. Heights on the right.',
  hasFronts: true,
  frame: { x0: -460, x1: RUN + 700, y0: -480, y1: CEIL + 300 },
  decor: [
    ...elevationShell(RUN, 'scribed to the slab on site'),
    text(WA_X + WA_W / 2, MAIN + 120, 'LOFT — 5 hinged shutters, knobs + magnetic catch', { weight: 600, size: 36, when: 'closed' }),
    text(WA_X + WA_W / 2, MAIN + 120, 'LOFT — suitcases, seasonal', { weight: 600, size: 36, when: 'open' }),
    text(WA_X + WA_W / 2, 2100, '5 hinged shutters 1\'7" × 7\'8"', { weight: 600, size: 40, when: 'closed' }),
    text(WA_X + WA_W / 2, PLINTH / 2 - 12, 'plinth — set back 3"', { tone: 'onDark', size: 30 }),
    text((0 + DRW_W) / 2, 640, '3 drawers', { size: 34, when: 'closed' }),
    text((0 + DRW_W) / 2, 585, '6" each · soft-close', { tone: 'grey', size: 28, when: 'closed' }),
    text((0 + DRW_W) / 2, (MIR_BOT + MIR_BOT + MIR_H) / 2 - 45, 'MIRROR', { weight: 700, size: 40 }),
    text((0 + DRW_W) / 2, (MIR_BOT + MIR_BOT + MIR_H) / 2 - 90, '2\'0" × 3\'0" (610 × 915)', { tone: 'grey', size: 28 }),
    text((0 + DRW_W) / 2, DRW_H + 100, 'dresser top 2\'6"', { tone: 'grey', size: 30 }),
  ],
  dims: [
    { dir: 'h', a: 0, b: RUN, at: -190, ext: 0, post: ' run — measure on site', size: 46 },
    { dir: 'h', a: 0, b: DRW_W, at: -350, pre: 'dresser ', size: 38 },
    { dir: 'h', a: WA_X, b: RUN, at: -350, pre: 'wardrobe ', size: 38 },
    { dir: 'h', a: WA_X, b: bx(1), at: -350, pre: 'bay ', size: 34, when: 'open' },
    { dir: 'v', a: PLINTH, b: MAIN, at: -150, ext: 0, pre: 'shutter ', size: 36, when: 'closed' },
    { dir: 'v', a: MIR_BOT, b: MIR_BOT + MIR_H, at: -150, ext: 0, pre: 'mirror ', size: 34 },
    { dir: 'v', a: 0, b: DRW_H, at: -280, ext: 0, pre: 'dresser ', size: 34 },
  ],
  ladder: {
    x: RUN + 320,
    marks: [
      { mm: CEIL, label: 'slab' },
      { mm: FC, label: 'loft top / FC' },
      { mm: TOP_SHELF, label: 'top shelf', when: 'open' },
      { mm: ROD_C, label: 'long-hang rod', when: 'open' },
      { mm: ROD_B_HI, label: 'shirts rod', when: 'open' },
      { mm: MIR_BOT + MIR_H, label: 'mirror top' },
      { mm: FIX_D, label: 'fixed shelf', when: 'open' },
      { mm: MIR_BOT, label: 'mirror bottom' },
      { mm: ROD_B_LO, label: 'trousers rod', when: 'open' },
      { mm: KNOB_Y, label: 'shutter knob', when: 'closed' },
      { mm: DRAWER_TOPS_E[3]!, label: 'drawers top', when: 'open' },
      { mm: DRW_H, label: 'dresser top' },
      { mm: PLINTH, label: 'plinth' },
      { mm: 0, label: 'floor' },
    ],
  },
}

const plan: DrawingView = {
  id: 'plan',
  short: 'Plan',
  title: 'Plan — top view',
  caption: 'North wall run: dresser 1\'6" deep at the west end, wardrobe 2\'0" deep for the rest. The plinth (dashed) is set back 3". Every shutter swings 1\'7" into the room.',
  yDown: true,
  frame: { x0: -520, x1: RUN + 700, y0: -WALL_T - 140, y1: BAY + D + 420 },
  decor: [
    rect(-260, -WALL_T, RUN + 520 + WALL_T, WALL_T, { fill: 'hatch', sw: 1 }),
    text(RUN / 2, -WALL_T / 2 + 14, 'NORTH WALL (to bed corner at the east end)', { weight: 600, size: 32 }),
    text(RUN + 420, D + 320, 'BEDROOM', { tone: 'grey', weight: 700, size: 52 }),
    rect(0, 0, RUN, D - PLINTH_REC, { fill: 'gap', sw: 1, dash: true }),
    text(WA_X + WA_W / 2, (D - PLINTH_REC) / 2 + 10, 'plinth — dashed front line is 3" back from the room face', { tone: 'gap', size: 28 }),
    rect(0, 0, DRW_W, DRW_D, { fill: 'wood2', sw: 1.6 }),
    text(DRW_W / 2, DRW_D / 2 - 14, 'DRESSER', { weight: 600, size: 34 }),
    text(DRW_W / 2, DRW_D / 2 + 30, '1\'6" deep', { tone: 'grey', size: 30 }),
    rect(WA_X, 0, WA_W, D, { fill: 'back', sw: 1.6 }),
    text(WA_X + WA_W / 2, D / 2 - 40, 'WARDROBE', { weight: 600, size: 36 }),
    text(WA_X + WA_W / 2, D / 2 + 8, '2\'0" deep · 6 mm back panel', { tone: 'grey', size: 30 }),
    text(WA_X + WA_W / 2, D / 2 + 56, '5 bay dividers 18 mm', { tone: 'grey', size: 28 }),
    // section B–B through bay B
    { t: 'line', x1: -260, y1: bayMid(1) - 30, x2: RUN + 320, y2: bayMid(1), stroke: 'red', sw: 1, dash: true },
    text(-275, bayMid(1) - 14, 'B', { anchor: 'end', tone: 'red', weight: 700, size: 44 }),
    text(RUN + 335, bayMid(1) + 16, 'B', { anchor: 'start', tone: 'red', weight: 700, size: 44 }),
    // shutter swing: from the closed leaf (along the wall) to the open leaf (into the room), hinge at the bay seam
    ...Array.from({ length: 5 }, (_v, k): DrawingPrim =>
      (k % 2 === 0)
        ? { t: 'arc', x1: bx(k), y1: 6, x2: bx(k + 1), y2: 6 + SHUT_W, r: SHUT_W, sweep: 0, fill: 'none', stroke: 'grey', sw: 1, dash: true }
        : { t: 'arc', x1: bx(k + 1), y1: 6, x2: bx(k), y2: 6 + SHUT_W, r: SHUT_W, sweep: 1, fill: 'none', stroke: 'grey', sw: 1, dash: true }),
    text(bayMid(2), D + 130, 'every shutter swings 1\'7" into the room (south)', { tone: 'grey', size: 30 }),
  ],
  dims: [
    { dir: 'h', a: 0, b: RUN, at: D + 320, ext: D, post: ' wall to wall — measure on site', size: 44 },
    { dir: 'h', a: 0, b: DRW_W, at: -WALL_T - 70, pre: 'dresser ', size: 36 },
    { dir: 'h', a: WA_X, b: RUN, at: -WALL_T - 70, pre: 'wardrobe ', size: 36 },
    { dir: 'v', a: 0, b: D, at: RUN + 420, side: 'after', pre: 'wardrobe ', size: 36 },
    { dir: 'v', a: 0, b: DRW_D, at: WA_X - 160, side: 'before', pre: 'dresser ', size: 34 },
    { dir: 'v', a: D - PLINTH_REC - 26, b: D, at: RUN + 420, side: 'after', size: 26 },
  ],
}

const section: DrawingView = {
  id: 'section',
  short: 'Section B–B',
  title: 'Section B–B — side view through Bay B',
  caption: 'Looking west: the door side on the left, the wall on the right. Plinth set back 3", shelves 1\'11" deep, rods, the loft open above and the filler behind the false ceiling.',
  frame: { x0: -620, x1: D + WALL_T + 760, y0: -420, y1: CEIL + 300 },
  decor: [
    { t: 'line', x1: -400, y1: 0, x2: D + WALL_T + 380, y2: 0, stroke: 'ink', sw: 2.4 },
    text(-400, -70, 'FLOOR', { anchor: 'start', weight: 700, size: 40 }),
    rect(D, 0, WALL_T, CEIL, { fill: 'hatch', sw: 1 }),
    text(D + WALL_T / 2, 1500, 'NORTH WALL', { rotate: 90, weight: 700, size: 32 }),
    text(-480, 2100, 'ROOM', { rotate: -90, tone: 'grey', weight: 700, size: 48 }),
    rect(PLINTH_REC, 0, D - PLINTH_REC, PLINTH, { fill: 'plinth', sw: 1 }),
    text(PLINTH_REC + 60, PLINTH / 2 - 10, 'plinth 4" — 3" set back', { size: 28 }),
    rect(PLINTH_REC, FC, WALL_T + D - PLINTH_REC, CEIL - FC, { fill: 'hatch', stroke: 'none' }),
    text(PLINTH_REC + 30, FC + 110, 'false ceiling 4" behind — filler to the slab', { tone: 'grey', size: 30 }),
    rect(10, MAIN, D - BACK - 10, FC - MAIN - 10, { fill: 'wood3', sw: 1.4 }),
    text(D / 2 + 10, (MAIN + FC) / 2, 'LOFT — open bay', { weight: 600, size: 32 }),
    text(D / 2 + 10, 700, 'hanging space 1\'11" to the rod line', { tone: 'grey', size: 28 }),
    ...RODS.section,
  ],
  dims: [
    { dir: 'h', a: 0, b: D, at: -230, ext: 0, pre: 'depth ', size: 38 },
    { dir: 'h', a: 10, b: 10 + SHELF_D, at: -370, ext: 0, pre: 'shelves ', size: 32 },
    { dir: 'h', a: PLINTH_REC, b: PLINTH_REC + PLINTH, at: -370, side: 'after', pre: 'plinth ', size: 26 },
    { dir: 'h', a: D, b: D + WALL_T, at: CEIL + 120, ext: CEIL, size: 26 },
    { dir: 'h', a: 10, b: 10 + 425, at: ROD_B_HI + 90, pre: 'hang ', size: 28 },
  ],
  ladder: {
    x: D + WALL_T + 160,
    marks: [
      { mm: CEIL, label: 'slab' },
      { mm: FC, label: 'loft top / FC' },
      { mm: MAIN, label: 'main top' },
      { mm: ROD_C, label: 'long-hang rod (C)' },
      { mm: ROD_B_HI, label: 'shirts rod (B)' },
      { mm: FIX_D, label: 'fixed shelf (D)' },
      { mm: ROD_B_LO, label: 'trousers rod (B)' },
      { mm: DRAWER_TOPS_E[3]!, label: 'drawers top' },
      { mm: PLINTH, label: 'plinth' },
      { mm: 0, label: 'floor' },
    ],
  },
}

const shutter: DrawingView = {
  id: 'shutter',
  short: 'Shutter',
  title: 'Shutter detail — 5 alike, loft shutter beside',
  caption: 'Main shutter 1\'7" × 7\'8", 18 mm, edge-banded, 4 soft-close hinges (110°) — 100 mm from each end, the middle two evenly. Knob on the free edge at 4\'8" from the floor. Loft shutter: 2 hinges, knob + magnetic catch — hinged, not push-to-open.',
  frame: { x0: -420, x1: 2400, y0: PLINTH - 380, y1: MAIN + 420 },
  decor: [
    // the main shutter itself
    rect(0, PLINTH + GAP, SHUT_W, SHUT_H, { fill: 'wood2', sw: 2 }),
    { t: 'circle', x: SHUT_W - 30, y: KNOB_Y, r: 15, fill: 'brass', stroke: 'none' },
    rect(-330, PLINTH, 22, SHUT_H + 2 * GAP, { fill: 'hatch', stroke: 'none' }),
    ...hingesMain.map(h => ({ t: 'line', x1: 0, y1: PLINTH + GAP + h, x2: -310, y2: PLINTH + GAP + h, stroke: 'grey', sw: 0.8, dash: true }) as DrawingPrim),
    ...hingesMain.map(h => text(-330, PLINTH + GAP + h - 14, `hinge — ${h} from the shutter bottom`, { anchor: 'end', size: 36 })),
    text(SHUT_W - 45, KNOB_Y - 40, 'knob at 4\'8"', { anchor: 'end', tone: 'brass', size: 32 }),
    // loft shutter, to the same floor line for scale
    rect(1200, MAIN - GAP, SHUT_W, SHUT_L, { fill: 'wood2', sw: 1.4 }),
    ...LOFT_HINGES.map(h => ({ t: 'line', x1: 1200, y1: MAIN + h, x2: 1520, y2: MAIN + h, stroke: 'grey', sw: 0.8, dash: true }) as DrawingPrim),
    text(1540, MAIN + LOFT_HINGES[0]! - 14, 'hinge', { anchor: 'start', size: 34 }),
    text(1540, MAIN + LOFT_HINGES[1]! - 14, 'hinge', { anchor: 'start', size: 34 }),
    { t: 'circle', x: 1200 + SHUT_W - 26, y: MAIN + SHUT_L / 2, r: 13, fill: 'brass', stroke: 'none' },
    text(1200 + SHUT_W - 40, MAIN + SHUT_L / 2 - 45, 'knob + magnetic catch — hinged, NOT push-to-open', { anchor: 'end', size: 32 }),
  ],
  dims: [
    { dir: 'h', a: 0, b: SHUT_W, at: MAIN + 130, pre: 'shutter ', size: 40 },
    { dir: 'v', a: 0, b: SHUT_H, at: -180, ext: 0, pre: 'shutter ', size: 40 },
    { dir: 'h', a: 1200, b: 1200 + SHUT_W, at: FC + 150, ext: FC, pre: 'loft shutter ', size: 34 },
    { dir: 'v', a: MAIN, b: FC, at: 1200 + SHUT_W + 180, side: 'after', pre: 'loft ', size: 36 },
    { dir: 'v', a: KNOB_Y - 60, b: KNOB_Y + 60, at: SHUT_W + 150, side: 'after', pre: 'knob 120 clear', size: 24 },
  ],
}

// ---------------------------------------------------------------- parts, in drawing order (back to front)
const partRect = (k: number, y: number, h: number, w = T, o: Partial<DrawingPrim> = {}) => rect(bx(k) - w / 2, y, w, h, o)
const drw = (front: number) => rect(1, front - 152, DRW_W - 2, 152)

const parts: DrawingPart[] = [
  {
    id: 'back', name: 'Back panel', cut: 'back', group: 'carcass',
    note: '6 mm, between the end panels, on the north wall.',
    views: {
      front: [],
      plan: [rect(WA_X + 9, 0, BAY, BACK, { fill: 'wood3', sw: 1 })],
      section: [rect(D - BACK, PLINTH, BACK, FC - PLINTH, { fill: 'wood3', sw: 1 })],
    },
  },
  {
    id: 'plinth', name: 'Plinth, full run', cut: 'plinth', group: 'finish',
    note: '4" high, set back 3" from the front, dark polish; shallower under the dresser.',
    views: {
      front: [rect(0, 0, RUN, PLINTH, { fill: 'plinth', sw: 1 })],
      section: [rect(PLINTH_REC, 0, D - BACK - PLINTH_REC, PLINTH, { fill: 'plinth', sw: 1 })],
    },
  },
  {
    id: 'filler', name: 'Filler to slab', cut: 'filler', group: 'finish',
    note: 'Behind the false ceiling, from the loft top to the slab; scribed on site. Also scribe ½" fillers at both wall ends.',
    views: {
      front: [rect(0, FC, RUN, CEIL - FC, { fill: 'wood3', sw: 1 })],
      section: [rect(PLINTH_REC - 20, FC, D - BACK - PLINTH_REC + 20, CEIL - FC, { fill: 'wood3', sw: 1 })],
    },
  },
  {
    id: 'end-panels', name: 'End panels (W + E)', cut: 'end', group: 'carcass',
    note: 'Plinth to loft top. Teak veneer outside on the west end; 4 anchors each into the north wall.',
    views: {
      front: [rect(WA_X, PLINTH, T, FC - PLINTH, { fill: 'wood3', sw: 1 }), rect(RUN - T, PLINTH, T, FC - PLINTH, { fill: 'wood3', sw: 1 })],
      plan: [rect(WA_X + 4, 9, T, D - 2 * 9, { fill: 'wood3', sw: 1 }), rect(RUN - T + 4, 9, T, D - 2 * 9, { fill: 'wood3', sw: 1 })],
    },
  },
  {
    id: 'part-main', name: 'Bay dividers, main', cut: 'part-main', group: 'carcass',
    note: 'Four, between the bottom board and the main top.',
    views: {
      front: [1, 2, 3, 4].flatMap(k => [partRect(k, PLINTH + T, MAIN - T - PLINTH - T)]),
      plan: [1, 2, 3, 4].map(k => rect(bx(k) - T / 2, 0, T, D - 2 * 9, { fill: 'wood3', sw: 1 })),
    },
  },
  {
    id: 'part-loft', name: 'Bay dividers, loft', cut: 'part-loft', group: 'carcass',
    note: 'The dividers continue above the main top: the loft is one open bay per shutter.',
    views: {
      front: [1, 2, 3, 4].flatMap(k => [partRect(k, MAIN + T, FC - T - MAIN - T)]),
    },
  },
  {
    id: 'bottom', name: 'Bottom board, main', cut: 'bottom', group: 'carcass',
    views: {
      front: [rect(WA_X + T, PLINTH, WA_W - 2 * T, T, { fill: 'wood3', sw: 1 })],
      section: [rect(10, PLINTH, D - BACK - 10 - T, T, { fill: 'wood3', sw: 1 })],
    },
  },
  {
    id: 'main-top', name: 'Main top / loft floor', cut: 'main-top', group: 'carcass',
    views: {
      front: [rect(WA_X + T, MAIN - T, WA_W - 2 * T, T, { fill: 'wood3', sw: 1 })],
      section: [rect(10, MAIN - T, D - BACK - 10 - T, T, { fill: 'wood3', sw: 1 })],
    },
  },
  {
    id: 'loft-top', name: 'Loft top', cut: 'loft-top', group: 'carcass',
    views: {
      front: [rect(WA_X + T, FC - T, WA_W - 2 * T, T, { fill: 'wood3', sw: 1 })],
      section: [rect(10, FC - T, D - BACK - 10 - T, T, { fill: 'wood3', sw: 1 })],
    },
  },
  {
    id: 'dresser', name: 'Dresser carcass', cut: 'dresser', group: 'carcass',
    note: '2\'0" W × 1\'6" D × 2\'6" H: sides to 2\'6", bottom board, 3 drawer rows and an open cubby 2\'2" → 2\'6" under the top board.',
    views: {
      front: [
        rect(0, PLINTH, T, DRW_TOP_BOT - PLINTH - T, { fill: 'wood3', sw: 1 }),
        rect(DRW_W - T, PLINTH, T, DRW_TOP_BOT - PLINTH - T, { fill: 'wood3', sw: 1 }),
        rect(T, PLINTH, DRW_W - 2 * T, T, { fill: 'wood3', sw: 1 }),
        rect(T, DRW_TOP_BOT - T, DRW_W - 2 * T, T, { fill: 'wood3', sw: 1 }),
      ],
    },
  },
  {
    id: 'shelf-a', name: 'Bay A — folded + shoes', cut: 'shelf-a', group: 'inside',
    note: 'Shoe shelf 8" fixed; 6 adjustable above on 5 mm pins; the 7\'8" top shelf fixed.',
    views: {
      front: [
        ...SHELVES_A.map(h => rect(bx(0) + 9, h - T, BAY - 2 * T, T, { fill: h === SHOE || h === TOP_SHELF ? 'wood3' : 'wood', sw: 1 })),
        text(bayMid(0), 1200, 'FOLDED +', { weight: 600, size: 34, when: 'open' }),
        text(bayMid(0), 1140, 'SHOES', { weight: 600, size: 34, when: 'open' }),
      ],
    },
  },
  {
    id: 'rod-b', name: 'Bay B — double-hang rods', cut: undefined, group: 'inside',
    note: 'Shirts rod to 6\'0", trousers rod to 3\'8". 1½" oval chrome, 432 from the wall.',
    views: {
      front: RODS.front,
      section: RODS.section,
      plan: [rect(bx(1) + 9, ROD_X - 19, BAY - 18, 38, { fill: 'none', stroke: 'grey', sw: 1 })],
    },
  },
  {
    id: 'bay-c', name: 'Bay C — long-hang', cut: undefined, group: 'inside',
    note: 'Rod to 6\'8" — sarees, gowns; 5\'10" clear below. Drop the rod to 6\'2" if nothing that long.',
    views: {
      front: [...rod(bx(2) + 9, bx(3) - 9, ROD_C), text(bayMid(2), 1550, 'LONG-HANG', { weight: 600, size: 34, when: 'open' }), text(bayMid(2), 1480, 'sarees · gowns', { tone: 'grey', size: 30, when: 'open' })],
      plan: [],
    },
  },
  {
    id: 'bay-d', name: 'Bay D — half-hang + blankets', cut: 'shelf-d', group: 'inside',
    note: 'Rod to 5\'0"; the 5\'4" shelf fixed, two adjustable above it.',
    views: {
      front: [
        ...rod(bx(3) + 9, bx(4) - 9, ROD_D),
        ...SHELVES_D.map(h => rect(bx(3) + 9, h - T, BAY - 2 * T, T, { fill: h === FIX_D ? 'wood3' : 'wood', sw: 1 })),
        text(bayMid(3), 1350, 'HALF-HANG', { weight: 600, size: 34, when: 'open' }),
        text(bayMid(3), 1290, 'blankets above', { tone: 'grey', size: 30, when: 'open' }),
      ],
    },
  },
  {
    id: 'bay-e', name: 'Bay E — drawers + shelves', cut: 'shelf-e', group: 'inside',
    note: 'Four 8" drawers (plinth → 3\'0"), 7 shelves above to the 7\'8" top. Swap bays D and E if you would rather have the drawers near the dresser.',
    views: {
      front: [
        ...DRAWER_TOPS_E.map(top => rect(bx(4) + 9, top - 203, BAY - 2 * T, 203, { fill: 'back', dash: true, sw: 1, when: 'open' })),
        ...SHELVES_E.map(h => rect(bx(4) + 9, h - T, BAY - 2 * T, T, { fill: 'wood', sw: 1 })),
      ],
    },
  },
  {
    id: 'drawer-boxes-drw', name: 'Dresser drawer boxes', cut: 'drawer-boxes-drw', group: 'inside',
    note: '12 mm ply, 6 mm bottom, on 400 mm Hettich soft-close full-extension runners.',
    views: {
      front: [0, 1, 2].map(i => rect(4, DRW_FRONTS[i]! - 152 + 6, DRW_W - 8, 152 - 12, { fill: 'back', dash: true, sw: 1, when: 'open' })),
    },
  },
  {
    id: 'drawer-boxes-e', name: 'Wardrobe drawer boxes (E)', cut: 'drawer-boxes-e', group: 'inside',
    note: '12 mm ply, 6 mm bottom, on 500 mm Hettich soft-close full-extension runners.',
    views: {
      section: [rect(10, PLINTH + 20, 500, DRAWER_TOPS_E[3]! - PLINTH - 40, { fill: 'none', dash: true, sw: 1 })],
    },
  },
  {
    id: 'shutters', name: 'Wardrobe shutters', cut: 'shutters', group: 'fronts',
    note: 'Five, 1\'7" × 7\'8", 18 mm edge-banded, 4 soft-close hinges each, knob at 4\'8". All hinge on their bay seam and swing into the room.',
    views: {
      front: Array.from({ length: 5 }, (_v, k): DrawingPrim[] =>
        k % 2 === 0
          ? [rect(bx(k + 1) - SHUT_W - GAP / 2, PLINTH + GAP, SHUT_W, SHUT_H, { fill: 'wood2', sw: 1.4 }), { t: 'circle', x: bx(k + 1) - SHUT_W + 30, y: KNOB_Y, r: 10, fill: 'brass', stroke: 'none' } as DrawingPrim]
          : [rect(bx(k) + GAP / 2, PLINTH + GAP, SHUT_W, SHUT_H, { fill: 'wood2', sw: 1.4 }), { t: 'circle', x: bx(k) + SHUT_W - 30, y: KNOB_Y, r: 10, fill: 'brass', stroke: 'none' } as DrawingPrim]).flat(),
      section: [rect(0, PLINTH + GAP, 20, SHUT_H, { fill: 'wood2', sw: 1.2 })],
      plan: Array.from({ length: 5 }, (_v, k): DrawingPrim[] =>
        k % 2 === 0
          ? [rect(bx(k), 5, SHUT_W, 18, { fill: 'wood2', sw: 1 }) as DrawingPrim, { t: 'line', x1: bx(k + 1), y1: 6, x2: bx(k + 1), y2: 6 + SHUT_W, stroke: 'ink', sw: 1.8 } as DrawingPrim, { t: 'arc', x1: bx(k), y1: 6, x2: bx(k + 1), y2: 6 + SHUT_W, r: SHUT_W, sweep: 0, fill: 'none', stroke: 'grey', sw: 1, dash: true } as DrawingPrim]
          : [rect(bx(k + 1) - SHUT_W, 5, SHUT_W, 18, { fill: 'wood2', sw: 1 }) as DrawingPrim, { t: 'line', x1: bx(k), y1: 6, x2: bx(k), y2: 6 + SHUT_W, stroke: 'ink', sw: 1.8 } as DrawingPrim, { t: 'arc', x1: bx(k + 1), y1: 6, x2: bx(k), y2: 6 + SHUT_W, r: SHUT_W, sweep: 1, fill: 'none', stroke: 'grey', sw: 1, dash: true } as DrawingPrim]).flat(),
    },
  },
  {
    id: 'loft-shutters', name: 'Loft shutters', cut: 'loft-shutters', group: 'fronts',
    note: 'Five, 1\'7" × 1\'4", hinged with 2 soft-close hinges each, knob + magnetic catch. NOT push-to-open.',
    views: {
      front: Array.from({ length: 5 }, (_v, k): DrawingPrim[] =>
        k % 2 === 0
          ? [rect(bx(k + 1) - SHUT_W - GAP / 2, MAIN + GAP, SHUT_W, SHUT_L, { fill: 'wood2', sw: 1.4 }), { t: 'circle', x: bx(k + 1) - SHUT_W + 28, y: MAIN + SHUT_L / 2, r: 9, fill: 'brass', stroke: 'none' } as DrawingPrim]
          : [rect(bx(k) + GAP / 2, MAIN + GAP, SHUT_W, SHUT_L, { fill: 'wood2', sw: 1.4 }), { t: 'circle', x: bx(k) + SHUT_W - 28, y: MAIN + SHUT_L / 2, r: 9, fill: 'brass', stroke: 'none' } as DrawingPrim]).flat(),
      section: [rect(0, MAIN + GAP, 20, SHUT_L, { fill: 'wood2', sw: 1.2 })],
    },
  },
  {
    id: 'drawer-fronts-drw', name: 'Dresser drawer fronts', cut: 'drawer-fronts-drw', group: 'fronts',
    views: {
      front: [0, 1, 2].map(i => drw(DRW_FRONTS[i]!)),
    },
  },
  {
    id: 'drawer-fronts-e', name: 'Wardrobe drawer fronts (E)', cut: 'drawer-fronts-e', group: 'fronts',
    views: {
      front: DRAWER_TOPS_E.map(top => rect(bx(4) + 2, top - 203, BAY - 4, 203, { fill: 'wood2', sw: 1.4 })),
    },
  },
  {
    id: 'mirror', name: 'Mirror', cut: 'mirror', group: 'finish',
    note: '610 × 915, 5 mm, on 4 clips + mirror adhesive. Bottom edge 10" above the dresser top, centred on it.',
    views: {
      front: [rect(0, MIR_BOT, DRW_W, MIR_H, { fill: 'glass', sw: 1.6 })],
      section: [],
    },
  },
]

export const BEDROOM_WARDROBE_MODEL: DrawingModel = {
  views: [front, plan, section, shutter],
  parts,
}
