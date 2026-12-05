// Shared types for the Flat 06 floor plan data (app/data/flat06-plan.json).
// Plan units: 1 unit = 10 mm, origin top-left, x → east, y → south.

export type PlanRoom = { id: string, name: string, size: string, rect: number[], mep: string, center?: [number, number] }
export type PlanText = { t: string, x: number, y: number, s: number, d?: number }
export type PlanMep = { l: string, x: number, y: number, s: 'e' | 'p' | 'f', r: string }
export type PlanData = {
  width: number
  height: number
  walls: number[][]
  openings: string
  dims: string
  ticks: number[][]
  dimTexts: PlanText[]
  labels: PlanText[]
  misc: PlanText[]
  furniture: string
  furnitureFill: string
  rooms: PlanRoom[]
  mep: PlanMep[]
}
