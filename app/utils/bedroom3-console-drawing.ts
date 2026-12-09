// Bedroom 3 (master) TV console: wall-hung on the west wall, centred on the bed, rounded front
// (r50 corners, bullnosed r10 top edge), three open cubbies, the 32" TV mounted above it.
// Console front: x from the north end, y up from the floor; section: x from the front face to the wall. All mm.
import type { DrawingModel, DrawingPart, DrawingPrim, DrawingView } from '~/types/drawing'

// ---- TV console: wall-hung on the west wall, centred on the bed; rounded front (r50 corners, r10 top edge)
const T = 18 // 18 mm board — same thickness everywhere
const WALL_T = 150 // wall band drawn next to the console in the section
const CV_L = 915 // 3'0"
const CV_TD = 305 // top depth — 1'0"
const CV_D = 250 // carcass depth, back against the wall
const CV_TOP = 610 // 2'0" top face
const CV_BOT = 255 // underside of the bottom board — 10" clear under
const CV_H = CV_TOP - T - CV_BOT // 337 carcass height
const R_EDGE = 50 // rounded vertical corners of the top, front
const TV_W = 705 // 32", 16:9
const TV_H = 400
const TV_BOT = 1020 // 3'4" — panel bottom; centre sits at about 3'10"

const rect = (x: number, y: number, w: number, h: number, o: Partial<DrawingPrim> = {}): DrawingPrim => ({ t: 'rect', x, y, w, h, fill: 'wood', ...o } as DrawingPrim)
const text = (x: number, y: number, s: string, o: Partial<Extract<DrawingPrim, { t: 'text' }>> = {}): DrawingPrim => ({ t: 'text', x, y, text: s, ...o })

const consoleFront: DrawingView = {
  id: 'console',
  short: 'Console',
  title: 'TV console — front elevation',
  caption: 'Wall-hung floating console on the west wall, centred on the bed, with the 32" TV mounted above it. Front corners rounded r50 and the top edge bullnosed r10 — show the carpenter the radius, it reads as "soft corner", not square. No legs: it hangs on two concealed brackets.',
  frame: { x0: -300, x1: CV_L + 680, y0: -260, y1: 1600 },
  decor: [
    { t: 'line', x1: -220, y1: 0, x2: CV_L + 80, y2: 0, stroke: 'ink', sw: 2.4 },
    text(-220, -70, 'FLOOR', { anchor: 'start', weight: 700, size: 34 }),
    text(CV_L / 2, -130, 'west wall — nothing fixed below 2\'0" (bracket zone) except the anchors', { tone: 'grey', size: 30 }),
    // TV above the console
    rect((CV_L - TV_W) / 2, TV_BOT, TV_W, TV_H, { fill: 'glass', sw: 1.6 }),
    text(CV_L / 2, TV_BOT + TV_H / 2 + 12, '32" TV — wall-mounted', { size: 34 }),
    text(CV_L / 2, TV_BOT + TV_H / 2 - 32, '3\'4" → 4\'8"', { tone: 'grey', size: 28 }),
  ],
  dims: [
    { dir: 'h', a: 0, b: CV_L, at: -210, ext: 0, post: ' console — centred on the bed', size: 42 },
    { dir: 'h', a: (CV_L - TV_W) / 2, b: (CV_L + TV_W) / 2, at: TV_BOT + TV_H + 110, pre: 'TV ', size: 32 },
    { dir: 'v', a: 0, b: CV_TOP, at: -140, ext: 0, pre: 'top 2\'0"', size: 38 },
    { dir: 'v', a: 0, b: CV_BOT, at: CV_L + 150, ext: CV_BOT, side: 'after', post: ' under the console — feet/toes clear', size: 30 },
    { dir: 'v', a: TV_BOT, b: TV_BOT + TV_H, at: (CV_L - TV_W) / 2 - 140, ext: (CV_L - TV_W) / 2, side: 'before', pre: 'TV ', size: 36 },
  ],
  ladder: {
    x: CV_L + 320,
    marks: [
      { mm: TV_BOT + TV_H, label: 'TV top' },
      { mm: TV_BOT, label: 'TV bottom' },
      { mm: CV_TOP, label: 'console top' },
      { mm: CV_BOT, label: 'console underside' },
      { mm: 0, label: 'floor' },
    ],
  },
}

const consoleSide: DrawingView = {
  id: 'console-side',
  short: 'C. section',
  title: 'TV console — section (side view)',
  caption: 'Looking north: carcass 10" deep against the wall, the top overhanging to 12" with its front edge bullnosed r10. Cubby open at the back for cables; a Ø 40 grommet through the top rear; concealed steel brackets carry the whole console into the wall.',
  frame: { x0: -520, x1: CV_TD + WALL_T + 620, y0: -300, y1: 1620 },
  decor: [
    { t: 'line', x1: -360, y1: 0, x2: CV_TD + WALL_T + 260, y2: 0, stroke: 'ink', sw: 2.4 },
    text(-360, -70, 'FLOOR', { anchor: 'start', weight: 700, size: 40 }),
    rect(CV_TD, 0, WALL_T, TV_BOT + TV_H + 34, { fill: 'hatch', sw: 1 }),
    text(CV_TD + WALL_T / 2, 900, 'WEST WALL', { rotate: -90, weight: 700, size: 30 }),
    text(-300, 1300, 'ROOM', { rotate: -90, tone: 'grey', weight: 700, size: 44 }),
    // TV beyond, on the wall
    rect(CV_TD - 12, TV_BOT, 12, TV_H, { fill: 'glass', sw: 1.2 }),
    text(CV_TD - 40, TV_BOT + TV_H / 2 + 40, 'TV panel', { anchor: 'end', tone: 'grey', size: 28 }),
    text(CV_TD - 40, TV_BOT + TV_H / 2, '12" off the wall', { anchor: 'end', tone: 'grey', size: 24 }),
  ],
  dims: [
    { dir: 'h', a: 0, b: CV_TD, at: -210, ext: 0, post: ' top — 1\'0"', size: 38 },
    { dir: 'h', a: CV_TD - CV_D, b: CV_TD, at: -330, ext: 0, pre: 'carcass ', size: 30 },
    { dir: 'h', a: CV_TD, b: CV_TD + WALL_T, at: CV_TOP + 120, ext: CV_TOP, size: 26 },
    { dir: 'h', a: CV_TD - CV_D, b: CV_TD, at: 440, pre: 'cubby ', size: 28 },
  ],
  ladder: {
    x: CV_TD + WALL_T + 150,
    marks: [
      { mm: TV_BOT + TV_H, label: 'TV top' },
      { mm: TV_BOT, label: 'TV bottom' },
      { mm: CV_TOP, label: 'console top' },
      { mm: CV_BOT, label: 'underside' },
      { mm: 0, label: 'floor' },
    ],
  },
}

const parts: DrawingPart[] = [
  // ---------------------------------------------------------------- TV console (west wall, wall-hung)
  {
    id: 'console-top', name: 'Console top (rounded front)', cut: 'console-top', group: 'carcass',
    note: '18 mm BWP over the carcass by 2¼" at the front: front corners rounded r50, top edge bullnosed r10 all round. Ø 40 cable grommet 2" back of the front edge, centred.',
    views: {
      front: [rect(0, CV_TOP - T, CV_L, T, { fill: 'wood3', sw: 1.6 })],
      'console': [rect(0, CV_TOP - T, CV_L, T, { fill: 'wood3', sw: 1.6 })],
      'console-side': [
        rect(10, CV_TOP - T, CV_TD - 10, T, { fill: 'wood3', sw: 1.4 }),
        { t: 'arc', x1: 0, y1: CV_TOP - T, x2: 10, y2: CV_TOP, r: 10, sweep: 1, fill: 'none', stroke: 'ink', sw: 1.4 },
      ] as DrawingPrim[],
    },
  },
  {
    id: 'console-sides', name: 'Console end panels', cut: 'console-sides', group: 'carcass',
    note: 'Back edges against the wall; the top hides them from above.',
    views: {
      'console': [rect(0, CV_BOT, T, CV_H, { fill: 'wood3', sw: 1.4 }), rect(CV_L - T, CV_BOT, T, CV_H, { fill: 'wood3', sw: 1.4 })],
      'console-side': [rect(CV_TD - CV_D, CV_BOT, CV_D, CV_H, { fill: 'none', stroke: 'grey', dash: true, sw: 1 })],
    },
  },
  {
    id: 'console-bottom', name: 'Console bottom board', cut: 'console-bottom', group: 'carcass',
    views: {
      'console': [rect(T, CV_BOT, CV_L - 2 * T, T, { fill: 'wood3', sw: 1.4 })],
      'console-side': [rect(CV_TD - CV_D, CV_BOT, CV_D, T, { fill: 'wood3', sw: 1.2 })],
    },
  },
  {
    id: 'console-divs', name: 'Console dividers', cut: 'console-divs', group: 'carcass',
    note: 'Two — three open cubbies: for a set-top box / router (leave the back open, ventilation), a drawer later if wanted, books and remotes.',
    views: {
      'console': [rect(296, CV_BOT, T, CV_H, { fill: 'wood3', sw: 1.4 }), rect(601, CV_BOT, T, CV_H, { fill: 'wood3', sw: 1.4 })],
    },
  },
  {
    id: 'console-bracket', name: 'Concealed brackets', group: 'services',
    note: 'Two heavy-duty concealed steel floating-shelf brackets (350 mm) at the quarter points of the run, screwed 90 mm into the west wall; the carcass drops onto and screws up into them. 6 wall anchors + 2 top screws through the back rail into the wall.',
    views: {
      'console-side': [
        rect(CV_TD - 95, CV_BOT + T, 85, 50, { fill: 'metal', sw: 1.2 }),
        text(CV_TD - 137, CV_BOT + 115, 'concealed bracket — 90 mm into the wall', { anchor: 'end', tone: 'grey', size: 26 }),
      ],
    },
  },
]

export const BEDROOM_CONSOLE_MODEL: DrawingModel = {
  views: [consoleFront, consoleSide],
  parts,
}
