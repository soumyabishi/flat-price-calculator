// Shared types for the Flat 06 floor plan data (app/data/flat06-plan.json).
// Plan units: 1 unit = 10 mm, origin top-left, x → east, y → south.

// clear: width × depth in mm as figured on the architect's drawing (the drawn walls can differ by ~5 mm)
export type PlanRoom = { id: string, name: string, size: string, rect: number[], clear: [number, number], mep: string, center?: [number, number] }
// box: optional frame [x0, y0, x1, y1] the text is drawn centred in (e.g. the area tag)
export type PlanText = { t: string, x: number, y: number, s: number, d?: number, box?: number[] }
export type PlanMep = { l: string, x: number, y: number, s: 'e' | 'p' | 'f', r: string }
// Everything else drawn on the same sheet: corridor, lift/stair core, lobbies, slices of the neighbouring flats.
// Same units as the flat; it extends past 0..width / 0..height.
export type PlanContext = {
  bounds: [number, number, number, number] // x0, y0, x1, y1
  walls: string // SVG path data, filled
  lines: string // SVG path data, stroked
  fills: string // SVG path data, small solid marks
  texts: PlanText[]
}
// Phone / TV / internet / intercom points and the conduits that feed them, from the as-built communication layout.
export type PlanCommKind = 'tv' | 'lan' | 'tel' | 'int'
export type PlanComm = {
  source: string
  junction: [number, number] // communication junction box: where the building's incoming cable is split to every room
  junctionSide?: 'n' | 's' | 'e' | 'w' // wall it's mounted on; junction is then on that wall's face
  incoming: number[][] // polyline: building riser → junction box
  routes: { to: string, pts: number[][] }[] // simplified conduit runs, junction box → outlets
  outlets: { k: PlanCommKind, x: number, y: number, room: string, side?: 'n' | 's' | 'e' | 'w' }[] // x,y on the wall face when side is set
}
// Lights, fans, switchboards and sockets from the electrical layout. pt = the drawing's point / circuit label
// (numbers are light points, F1–F8 ceiling fans); a switchboard's pt lists the points it switches.
export type PlanElecKind = 'fan' | 'ceiling' | 'wall' | 'mirror' | 'tube' | 'foot' | 'wardrobe' | 'exhaust'
  | 'switch' | 'socket' | 'power' | 'bell' | 'buzzer' | 'db'
export type PlanElecPoint = {
  k: PlanElecKind
  x: number
  y: number
  x1?: number, y1?: number, x2?: number, y2?: number // tube light ends
  pt?: string
  note?: string
  room: string
  side?: 'n' | 's' | 'e' | 'w' // wall-mounted: x, y is on the face of the wall on this side of the item
}
export type PlanElec = { source: string, points: PlanElecPoint[] }
export type PlanData = {
  width: number
  height: number
  walls: number[][]
  openings: string
  dims: string
  ticks: number[][] // dimension ticks as segments [x1, y1, x2, y2]; slanted as drawn on the PDF
  dimTexts: PlanText[]
  labels: PlanText[]
  misc: PlanText[]
  furniture: string
  furnitureFill: string
  rooms: PlanRoom[]
  mep: PlanMep[]
  context?: PlanContext
  comm?: PlanComm
  elec?: PlanElec
  fire?: PlanFire
  firefighting?: PlanFirefighting
  ac?: PlanAc
  water?: PlanWater
}

// Fire alarm detectors and the piped-gas (LPG) line, from the fire alarm & LPG layout.
export type PlanFireKind = 'smoke' | 'heat' | 'gas' | 'duct' | 'valve' | 'prs' | 'meter' | 'hob'
export type PlanFire = {
  source: string
  cable: number[][][] // fire-alarm cable runs (polylines) in the ceiling
  gas: number[][] // gas pipe: duct → valve → regulator → meter → hob
  points: { k: PlanFireKind, x: number, y: number, room: string, side?: 'n' | 's' | 'e' | 'w', note?: string }[]
}

// Sprinklers, their water pipes and the corridor extinguishers, from the fire fighting layout.
export type PlanFfKind = 'sprinkler' | 'ext-co2' | 'ext-water'
export type PlanFirefighting = {
  source: string
  pipes: { d: number, pts: number[][] }[] // sprinkler mains, d = pipe size in mm
  // wall sprinklers: x,y on the wall face; from = the point on the main it branches off
  points: { k: PlanFfKind, x: number, y: number, room: string, side?: 'n' | 's' | 'e' | 'w', from?: [number, number], note?: string }[]
}

// Split ACs, geysers and their power conduits, from the Power & AC layout.
export type PlanAcKind = 'ac' | 'acsw' | 'odu' | 'geyser' | 'gsw'
export type PlanAc = {
  source: string
  conduits: number[][][] // 25 mm power conduits from the DB to each AC point and geyser switch
  points: { k: PlanAcKind, pt: string, x: number, y: number, room: string, side?: 'n' | 's' | 'e' | 'w', note?: string }[]
}

// Plumbing fixtures, the water meter and the plumbing shafts, from the as-built water supply & drainage layout.
export type PlanWaterKind = 'ewc' | 'hf' | 'wb' | 'sh' | 'ft' | 'ks' | 'aqp' | 'wm' | 'dw' | 'meter' | 'shaft'
export type PlanWater = {
  source: string
  points: { k: PlanWaterKind, x: number, y: number, room: string, note?: string }[]
}

// ---- interior plans: your own furniture and the electrical changes it needs, one or more options per room ----
export type InteriorItemKind = 'wardrobe' | 'bed' | 'headboard' | 'dresser' | 'mirror' | 'zone' | 'shelf' | 'side' | 'desk' | 'chair' | 'tv' | 'console'
  | 'counter' | 'hob' | 'sink' | 'fridge' | 'unit' | 'appliance' | 'shelves' | 'sofa' | 'back' | 'table' | 'display' | 'panel'
  | 'soundbar' | 'sub' | 'lamp' | 'round' | 'cabinet'
export type InteriorItem = {
  id: string
  k: InteriorItemKind
  label: string
  size?: string // as written on the drawing, e.g. 8'1½" × 2'0"
  rect: [number, number, number, number] // x, y, w, h in plan units (10 mm)
  shutters?: number // wardrobe: hinged shutters, opening towards `open`
  open?: 'n' | 's' | 'e' | 'w'
  head?: 'n' | 's' | 'e' | 'w' // bed: which wall the head is against
  optional?: boolean // drawn dashed
  poly?: number[][] // non-rectangular outline (e.g. an L-shaped sofa); rect is still its bounding box
  bays?: number // open shelving: number of bays
  part?: boolean // drawn, but not listed on its own (a sofa back, a burner…)
  tag?: string // shorter label drawn on the plan
  labelRect?: [number, number, number, number] // where to centre the label, if not the item itself
  color?: string // zones: outline colour
  note?: string
}
// keep = existing point that stays · move = existing point to relocate (to → the new point) · new = new position · light = existing point put to a new use
export type InteriorPointKind = 'keep' | 'move' | 'new' | 'light'
export type InteriorPoint = {
  id: string
  k: InteriorPointKind
  sym: string // which services-layer symbol: elec:switch, elec:socket, comm:tv, ac:ac, ac:gsw, fire:gas, ff:sprinkler, water:ks …
  x: number
  y: number
  label: string
  wall?: 'n' | 's' | 'e' | 'w'
  height?: string // recommended mounting height
  to?: string // move: id of the point it becomes
  note?: string
}
export type InteriorDim = { from: [number, number], to: [number, number], text: string }
export type InteriorOption = {
  id: string
  name: string // Option C
  title: string // Bed head east · hinged wardrobe · …
  roomName?: string // label drawn in the room
  labelAt?: [number, number]
  source?: string
  covers?: string[] // other rooms this layout furnishes (the kitchen plan also does the utility)
  items: InteriorItem[]
  dims: InteriorDim[]
  points: InteriorPoint[]
  notes: { heading: string, lines: string[] }[]
}
export type RoomInterior = { room: string, chosen: string, options: InteriorOption[] }

// how far a phone bottom sheet is pulled up
export type SheetSnap = 'peek' | 'half' | 'full'
