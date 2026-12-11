// Carpenter drawings, organised as one set of drawings per built piece. A room can hold several
// pieces (wardrobe, TV console, …): ROOM_UNITS maps a room id to its pieces in order, and each
// piece carries its model (parts drawn live in each view, see ~/types/drawing), cut list and
// hardware the carpenter quotes from. Parts point at their cut-list row by id.
import type { DrawingModel } from '~/types/drawing'
import { POOJA_MODEL } from './pooja-drawing'
import { BEDROOM_WARDROBE_MODEL } from './bedroom3-drawing'
import { BEDROOM_CONSOLE_MODEL } from './bedroom3-console-drawing'

export interface RoomDrawings {
  unit: string // short piece label for the piece tabs: 'Wardrobe', 'TV console', …
  title: string
  intro: string
  reference?: string
  model: DrawingModel
  summary: { label: string, value: string }[]
  cutList: { id: string, part: string, qty: string, size: string, material: string }[]
  hardware: string[]
  checks: string[]
}

// DRAWINGS, keyed by piece id: a room id when it has one piece, roomId-pieceId otherwise
export const DRAWINGS: Record<string, RoomDrawings> = {
  alcove: {
    unit: 'Pooja unit',
    title: 'Pooja unit — carpenter drawings',
    intro: 'Full-height unit for the alcove off the dining, after the reference photo: two fluted-glass doors with a jali band of brass bells, an open idol niche in the middle with a stone platform and drawers, and a loft to the ceiling. All sizes in feet-inches with millimetres in brackets. Measure the alcove on site before cutting: the walls may not be square.',
    model: POOJA_MODEL,
    summary: [
      { label: 'Overall', value: '5\'0" wide × 1\'6" deep × 9\'7" (floor to ceiling)' },
      { label: 'Main unit', value: '4" plinth → 7\'6"; loft 7\'6" → 9\'6" + 1" filler to the ceiling' },
      { label: 'Bays', value: 'side 1\'5" (432) · niche 1\'11" (584) · side 1\'5" (432), four 18 mm boards' },
      { label: 'Idol bay', value: 'stone top 2\'9" → canopy 4\'7" (1\'10" clear, 1\'4" deep), backlit' },
      { label: 'Doors', value: '2 × 1\'6" × 7\'1¾" fluted glass, jali 3\'3"–4\'9", hinged on the niche side' },
      { label: 'Position', value: 'front 4" behind the alcove line · 6" clear of the Toilet 3 wall' },
    ],
    cutList: [
      { id: 'end', part: 'End panels (N + S)', qty: '2', size: '2819 × 428', material: '18 mm BWP ply, teak veneer outside' },
      { id: 'part-main', part: 'Partitions, main unit', qty: '2', size: '2148 × 416', material: '18 mm BWP ply, teak veneer both faces' },
      { id: 'part-loft', part: 'Partitions, loft', qty: '2', size: '617 × 416', material: '18 mm BWP ply' },
      { id: 'bottom', part: 'Bottom board (on plinth)', qty: '1', size: '1484 × 416', material: '18 mm BWP ply' },
      { id: 'unit-top', part: 'Unit top / loft floor', qty: '1', size: '1484 × 416', material: '18 mm BWP ply' },
      { id: 'loft-top', part: 'Loft top', qty: '1', size: '1484 × 416', material: '18 mm BWP ply' },
      { id: 'filler', part: 'Ceiling filler', qty: '1', size: '1520 × 25, depth to the wall (600)', material: '18 mm ply, scribed on site' },
      { id: 'back', part: 'Back panel', qty: '1', size: '1484 × 2819, between the end panels', material: '12 mm BWP ply, teak veneer inside' },
      { id: 'side-shelves', part: 'Side-bay shelves', qty: '10 (5 a side)', size: '430 × 410', material: '18 mm ply, veneered edge · the 2\'8" one fixed, rest on pins' },
      { id: 'base-top', part: 'Base top under the stone', qty: '1', size: '584 × 416', material: '18 mm BWP ply (fixed)' },
      { id: 'niche-shelves', part: 'Canopy + niche shelves', qty: '3', size: '584 × 416', material: '18 mm ply, teak veneer, LED cut-outs in the canopy' },
      { id: 'stone', part: 'Stone platform', qty: '1', size: '590 × 438 × 25', material: 'granite / marble, ¾" front nosing, drip groove' },
      { id: 'diffuser', part: 'Backlight diffuser', qty: '1', size: '524 × 520', material: '6 mm opal acrylic in a 25 mm frame' },
      { id: 'drawer-fronts', part: 'Drawer fronts', qty: '2', size: '588 × 351', material: '18 mm ply, teak veneer' },
      { id: 'drawer-boxes', part: 'Drawer boxes', qty: '2', size: '558 W × 350 D × 280 H', material: '12 mm ply, 6 mm bottom' },
      { id: 'doors', part: 'Doors', qty: '2', size: '455 × 2178 × 22', material: 'teak frame 64 mm, fluted glass 5 mm, jali 18 mm' },
      { id: 'loft-shutters', part: 'Loft shutters', qty: '3', size: '455 · 600 · 455 × 629', material: '18 mm ply, teak veneer' },
      { id: 'plinth', part: 'Plinth', qty: '1 set', size: '1520 × 102, set back 75', material: '18 mm BWP ply, dark polish' },
    ],
    hardware: [
      'Concealed soft-close hinges, full overlay: 8 for the doors (4 each), 6 for the loft shutters',
      'Soft-close drawer runners 350 mm (14"), full extension: 2 pairs',
      'Push-to-open latches for the 3 loft shutters',
      'Brass knobs Ø 30 mm: 2 (doors) · 2 brass drawer pulls 120 mm',
      'Brass bells about 1½" with screw-eyes: 20 (10 per door) · 1 bell-chain hook in the canopy',
      'Shelf pins, brass: 32 (4 per adjustable shelf) · 32 mm line-boring in the side bays',
      'LED: 2 × 12 W warm-white strips + dimmer behind the acrylic; 2 × 7 W warm spots in the canopy — wired through the 6" gap to switch board N2',
      'Wall anchors: 4 per end panel into the N and S alcove walls, plus the floor — none into the Toilet 3 wall',
    ],
    checks: [
      'Measure the alcove width at floor, 4\'0" and ceiling; build to the smallest and scribe a filler at the wall.',
      'Measure the ceiling height at the front and back of the alcove — the loft and 1" filler take up the difference.',
      'Electrician runs the LED and spot wires through the gap before the back panel goes on.',
      'Fluted glass must be toughened; vertical flutes on both doors.',
      'Stone goes on after the carcass is fixed and levelled; keep the drip groove at the back.',
    ],
  },
  'bedroom-3-wardrobe': {
    unit: 'Wardrobe + dresser',
    title: 'Bedroom 3 (master) — wardrobe & dresser drawings',
    intro: 'The north-wall run: a 2\'0" × 1\'6" dresser with a wall mirror at the west end, then an 8\'1¼" × 2\'0" wardrobe under 5 hinged shutters, with a 1\'4" loft above (hinged, knobs — not push-to-open) whose top ends flush at the 9\'4" false-ceiling line, and a filler behind it to the 9\'7" slab. Inside: shoes, folded, double-hang, long-hang, half-hang, and a drawer bank. Heights are from the floor; sizes in millimetres.',
    reference: '/floor-plan/bedroom-3',
    model: BEDROOM_WARDROBE_MODEL,
    summary: [
      { label: 'Overall', value: '10\'1" (3073) run × 2\'0" deep × 9\'4" + 4" false ceiling (slab 9\'7")' },
      { label: 'Zones', value: '4" plinth → 8\'0" main wardrobe → 8\'0"–9\'4" loft → filler behind the FC' },
      { label: 'Wardrobe', value: '8\'1¼" wide (2463), 5 bays of 1\'7½", 5 hinged shutters 1\'7" × 7\'8"' },
      { label: 'Bays', value: 'A folded + shoes · B double-hang · C long-hang · D half-hang + blankets · E 4 drawers + shelves' },
      { label: 'Loft', value: '8\'0" → 9\'4", 5 hinged shutters 1\'7" × 1\'4", knobs + magnetic catch' },
      { label: 'Dresser', value: '2\'0" × 1\'6", top 2\'6", 3 drawers 6", open cubby 2\'2" → 2\'6"; mirror 2\'0" × 3\'0" at 3\'4"' },
      { label: 'Position', value: 'north wall, west end; every shutter swings 1\'7" into the room' },
    ],
    cutList: [
      { id: 'end', part: 'End panels (W + E)', qty: '2', size: '2336 × 610', material: '18 mm BWP ply, teak veneer outside' },
      { id: 'part-main', part: 'Bay dividers, main', qty: '4', size: '2282 × 580', material: '18 mm BWP ply' },
      { id: 'part-loft', part: 'Bay dividers, loft', qty: '4', size: '389 × 580', material: '18 mm BWP ply' },
      { id: 'bottom', part: 'Bottom board, main', qty: '1', size: '2427 × 580', material: '18 mm BWP ply' },
      { id: 'main-top', part: 'Main top / loft floor', qty: '1', size: '2427 × 580', material: '18 mm BWP ply' },
      { id: 'loft-top', part: 'Loft top', qty: '1', size: '2427 × 580', material: '18 mm BWP ply' },
      { id: 'back', part: 'Back panel', qty: '1', size: '2437 × 2725, between the end panels', material: '6 mm ply' },
      { id: 'plinth', part: 'Plinth, full run', qty: '1 set', size: '3073 × 533, set back 76 (457-deep dresser zone: 381)', material: '18 mm BWP ply, dark polish' },
      { id: 'dresser', part: 'Dresser carcass (sides × 2, bottom, top)', qty: '1 set', size: 'sides 642 × 457 · bottom 574 × 439 · top 610 × 457', material: '18 mm BWP ply, teak veneer outside' },
      { id: 'shelf-a', part: 'Bay A shelves', qty: '8', size: '457 × 580', material: '18 mm ply — shoe shelf 8" and top shelf fixed, rest on 5 mm pins' },
      { id: 'shelf-d', part: 'Bay D shelves', qty: '3', size: '457 × 580', material: '18 mm ply — the 5\'4" shelf fixed, 2 on pins' },
      { id: 'shelf-e', part: 'Bay E shelves', qty: '7', size: '457 × 580', material: '18 mm ply, on 5 mm pins' },
      { id: 'drawer-boxes-e', part: 'Drawer boxes, bay E', qty: '4', size: '445 W × 500 D × 165 H', material: '12 mm ply, 6 mm bottom' },
      { id: 'drawer-fronts-e', part: 'Drawer fronts, bay E', qty: '4', size: '486 × 203', material: '18 mm ply, edge-banded' },
      { id: 'drawer-boxes-drw', part: 'Dresser drawer boxes', qty: '3', size: '540 W × 380 D × 140 H', material: '12 mm ply, 6 mm bottom' },
      { id: 'drawer-fronts-drw', part: 'Dresser drawer fronts', qty: '3', size: '604 × 146', material: '18 mm ply, teak veneer' },
      { id: 'shutters', part: 'Wardrobe shutters', qty: '5', size: '2330 × 486', material: '18 mm ply, edge-banded all round' },
      { id: 'loft-shutters', part: 'Loft shutters', qty: '5', size: '400 × 486', material: '18 mm ply, edge-banded' },
      { id: 'filler', part: 'Filler to slab + wall ends', qty: '1 set', size: '3073 × 25 to the slab · ½" scribes at W + E', material: '18 mm ply, scribed on site' },
      { id: 'mirror', part: 'Mirror', qty: '1', size: '915 × 610', material: '5 mm, centred on the dresser, bottom at 3\'4"' },
    ],
    hardware: [
      'Concealed soft-close hinges: 20 for the wardrobe shutters (4 each, 110°), 10 for the loft (2 each) — all hinged, no push-to-open anywhere',
      'Knobs: 5 Ø 30 mm at 4\'8" on the wardrobe shutters · 5 loft knobs with magnetic roller catches',
      'Hanging rods: 4 × 455 mm (1\'6") oval chrome 38 mm — B upper + lower, C, D — with 2 pairs of flange sockets each',
      'Hettich soft-close full-extension runners: 4 pairs 500 mm (bay E) · 3 pairs 400 mm (dresser)',
      'Shelf pins, brass 5 mm: 60 (4 per adjustable shelf) · 32 mm line-boring for the bay A + E stacks',
      'Mirror: 4 clips + mirror adhesive, centred on the dresser',
      'Wall anchors: 4 per end panel into the north wall + plinth anchored to the floor; nothing fixed into the west wall near the door',
    ],
    checks: [
      'Measure the 10\'1" run at floor, 4\'0" and 8\'6"; walls may not be plumb — build to the smallest and scribe the two ½" fillers.',
      'Confirm the false-ceiling underside on the wall before cutting loft boards: the loft top must end flush at 9\'4", with the filler running behind the FC to the slab.',
      'All shutters hinge on their bay seams and swing into the room — check the bed-side shutter clears the 10" floating shelf and the 2\'6" bed gap before setting hinge sides.',
      'Long-hang clear height in Bay C is 5\'10" — confirm it takes your sarees/lehengas; drop the rod to 6\'2" otherwise.',
      'Dresser drawers are 1\'3" deep — they take folded sets, not the wardrobe overflow; the bay E stack tops out at 3\'0".',
      'Loft cavities are open per shutter — no shelves inside; keep anything stored there below the FC so it does not clash later.',
    ],
  },
  'bedroom-3-console': {
    unit: 'TV console',
    title: 'Bedroom 3 (master) — TV console drawings',
    intro: 'A 3\'0" × 1\'0" TV console, wall-hung at 2\'0" on two concealed steel brackets, its front corners rounded r50 and the top edge bullnosed r10, with three open cubbies and the 32" TV mounted on the wall above it. Centred on the bed on the west wall, clear of the entry-door swing. No legs — the carcass drops onto the brackets. Heights are from the floor; sizes in millimetres.',
    reference: '/floor-plan/bedroom-3',
    model: BEDROOM_CONSOLE_MODEL,
    summary: [
      { label: 'Overall', value: '3\'0" (915) long × 1\'0" deep × 1\'2" high, top face at 2\'0", floating' },
      { label: 'Front', value: 'rounded: corners r50, top edge bullnosed r10 — show the carpenter the sample' },
      { label: 'Cubbies', value: '3 open bays of 11"–11½" — set-top box / router at the back (ventilation), books, remotes' },
      { label: 'TV', value: '32" (705 × 400), wall-mounted above: bottom 3\'4", top 4\'8", panel 12" off the wall' },
      { label: 'Fixing', value: '2 concealed steel brackets 350 mm, 90 mm into the wall, at the quarter points' },
    ],
    cutList: [
      { id: 'console-top', part: 'TV console top (rounded front)', qty: '1', size: '915 × 305 · front corners r50, bullnose r10', material: '18 mm BWP ply, teak veneer · Ø 40 grommet, centred' },
      { id: 'console-sides', part: 'Console end panels', qty: '2', size: '337 × 250', material: '18 mm BWP ply, teak veneer outside' },
      { id: 'console-bottom', part: 'Console bottom board', qty: '1', size: '879 × 250', material: '18 mm BWP ply' },
      { id: 'console-divs', part: 'Console dividers', qty: '2', size: '337 × 250', material: '18 mm BWP ply, teak veneer' },
      { id: 'console-rail', part: 'Back fixing rail', qty: '1', size: '915 × 100, 12 mm, at the top back', material: '12 mm ply — the brackets also screw into it' },
    ],
    hardware: [
      'TV console: 2 heavy-duty concealed steel floating-shelf brackets 350 mm at the quarter points, screwed 90 mm into the west wall',
      '4 wall anchors + 2 top screws through the back rail; Ø 40 cable grommet; TV wall-anchor kit for the panel',
    ],
    checks: [
      'Confirm the west wall is solid masonry for the 90 mm bracket anchors, and find the existing conduit before drilling — a stud finder on masonry is a wire chaser.',
      'Keep the south end of the console clear of the entry-door swing.',
      'Electrician first: recessed socket + conduit behind the panel at 4\'0", so the plugs sit flat behind the TV.',
      'Level the brackets with each other and with the wall, shim before the carcass drops on.',
    ],
  },
}

// pieces per room, in the order the piece tabs show them
export const ROOM_UNITS: Record<string, string[]> = {
  alcove: ['alcove'],
  'bedroom-3': ['bedroom-3-wardrobe', 'bedroom-3-console'],
}

export function unitsFor(roomId: string): string[] {
  return ROOM_UNITS[roomId] ?? []
}
