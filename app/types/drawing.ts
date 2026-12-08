// Carpenter drawings as data: a unit is a set of parts (one per cut-list row), each drawn in one or more views.
// All coordinates are millimetres. Views with yDown false measure y up from the floor; plan views measure y down (south).

export type DrawingFill =
  | 'none' | 'wood' | 'wood2' | 'wood3' | 'back' | 'plinth' | 'stone' | 'glass' | 'fluted'
  | 'light' | 'gap' | 'hatch' | 'jali' | 'brass' | 'metal' | 'spot' | 'niche'
export type DrawingTone = 'ink' | 'grey' | 'none' | 'brass' | 'light' | 'gap' | 'red' | 'onDark'

// 'closed' shows only with the doors on, 'open' only with them off (views that have fronts)
export type DrawingWhen = 'closed' | 'open'

interface PrimStyle { fill?: DrawingFill, stroke?: DrawingTone, sw?: number, dash?: boolean, when?: DrawingWhen }
export type DrawingPrim =
  | ({ t: 'rect', x: number, y: number, w: number, h: number } & PrimStyle)
  | ({ t: 'line', x1: number, y1: number, x2: number, y2: number } & PrimStyle)
  | ({ t: 'circle', x: number, y: number, r: number } & PrimStyle)
  | ({ t: 'poly', pts: [number, number][] } & PrimStyle)
  // an arc from (x1,y1) to (x2,y2) of radius r — plan views only
  | ({ t: 'arc', x1: number, y1: number, x2: number, y2: number, r: number, sweep: 0 | 1 } & PrimStyle)
  | { t: 'text', x: number, y: number, text: string, size?: number, anchor?: 'start' | 'middle' | 'end', weight?: number, rotate?: -90 | 90, tone?: DrawingTone, when?: DrawingWhen }

export interface DrawingPart {
  id: string
  name: string
  cut?: string // id of its cut-list row
  note?: string
  // 'fronts' (doors, shutters, drawer fronts) come off with the Doors switch
  group: 'carcass' | 'inside' | 'fronts' | 'finish' | 'services'
  views: Partial<Record<string, DrawingPrim[]>>
}

// a dimension: from a to b along x ('h') or y ('v'), its line at `at`; extension lines start at `ext`
export interface DrawingDim {
  dir: 'h' | 'v'
  a: number
  b: number
  at: number
  ext?: number
  pre?: string
  post?: string
  size?: number
  side?: 'before' | 'after' // text above / left (default) or below / right
  when?: DrawingWhen
}

export interface DrawingView {
  id: string
  short: string
  title: string
  caption: string
  yDown?: boolean
  hasFronts?: boolean
  frame: { x0: number, x1: number, y0: number, y1: number }
  decor: DrawingPrim[]
  dims: DrawingDim[]
  ladder?: { x: number, marks: { mm: number, label: string, when?: DrawingWhen }[] }
}

export interface DrawingModel {
  views: DrawingView[]
  parts: DrawingPart[]
}

export type DrawingUnits = 'ftin' | 'mm' | 'both'
