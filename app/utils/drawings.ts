// Carpenter drawings per room: the unit as data (parts drawn live in each view, see ~/types/drawing)
// plus the cut list and hardware the carpenter quotes from. Parts point at their cut-list row by id.
import type { DrawingModel } from '~/types/drawing'
import { POOJA_MODEL } from './pooja-drawing'

export interface RoomDrawings {
  title: string
  intro: string
  reference?: string
  model: DrawingModel
  summary: { label: string, value: string }[]
  cutList: { id: string, part: string, qty: string, size: string, material: string }[]
  hardware: string[]
  checks: string[]
}

export const DRAWINGS: Record<string, RoomDrawings> = {
  alcove: {
    title: 'Pooja unit — carpenter drawings',
    intro: 'Full-height unit for the alcove off the dining, after the reference photo: two fluted-glass doors with a jali band of brass bells, an open idol niche in the middle with a stone platform and drawers, and a loft to the ceiling. All sizes in feet-inches with millimetres in brackets. Measure the alcove on site before cutting: the walls may not be square.',
    model: POOJA_MODEL,
    summary: [
      { label: 'Overall', value: '5\'0" wide × 1\'6" deep × 9\'8" (floor to ceiling)' },
      { label: 'Main unit', value: '4" plinth → 7\'6"; loft 7\'6" → 9\'7" + 1" filler to the ceiling' },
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
}
