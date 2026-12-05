// Shared types for the Flat 06 floor plan data (app/data/flat06-plan.json).
// Plan units: 1 unit = 10 mm, origin top-left, x → east, y → south.

// clear: width × depth in mm as figured on the architect's drawing (the drawn walls can differ by ~5 mm)
export type PlanRoom = { id: string, name: string, size: string, rect: number[], clear: [number, number], mep: string, center?: [number, number] }
export type PlanText = { t: string, x: number, y: number, s: number, d?: number }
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
}
