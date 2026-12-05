// Lights, fans, switchboards and sockets — shared by the plan canvas and the page legend.
import type { PlanElecKind, PlanElecPoint } from '~/types/floor-plan'

export type ElecGroup = 'light' | 'fan' | 'control' | 'power' | 'heavy' | 'mains'

export const ELEC_GROUP_COLOR: Record<ElecGroup, string> = {
  light: '#d97706',
  fan: '#0284c7',
  control: '#6366f1',
  power: '#dc2626',
  heavy: '#ea580c',
  mains: '#eab308',
}

export const ELEC_KINDS: Record<PlanElecKind, { label: string, hint: string, group: ElecGroup }> = {
  ceiling: { label: 'Ceiling light', hint: '18 W LED on the ceiling', group: 'light' },
  wall: { label: 'Wall light', hint: '12 W LED on the wall', group: 'light' },
  tube: { label: 'Tube light', hint: '4 ft LED batten', group: 'light' },
  mirror: { label: 'Mirror light', hint: 'Above a wash basin', group: 'light' },
  foot: { label: 'Foot light', hint: 'Low night light near the floor', group: 'light' },
  wardrobe: { label: 'Wardrobe light', hint: 'Inside / above the wardrobe', group: 'light' },
  fan: { label: 'Ceiling fan', hint: 'Fan point with regulator on the board', group: 'fan' },
  exhaust: { label: 'Exhaust fan', hint: 'Toilet ventilation', group: 'fan' },
  switch: { label: 'Switchboard', hint: 'Numbers say which lights / fans it switches', group: 'control' },
  socket: { label: 'Plug socket', hint: '6 A socket for small appliances', group: 'power' },
  power: { label: 'Power socket', hint: '16 A socket with its own switch, on its own circuit (P1–P7), for a heavy appliance', group: 'heavy' },
  db: { label: 'MCB distribution board', hint: 'Main switch and circuit breakers for the whole flat. Go here when power trips', group: 'mains' },
  bell: { label: 'Bell push', hint: 'Outside the main door', group: 'control' },
  buzzer: { label: 'Door bell buzzer', hint: 'Rings inside the flat', group: 'control' },
}

export const elecColor = (k: PlanElecKind) => ELEC_GROUP_COLOR[ELEC_KINDS[k].group]

// "1–3, F1" → ['1', '2', '3', 'F1']: the point numbers on a switchboard
export function switchedIds(pt: string) {
  const ids: string[] = []
  for (const tok of pt.split(',').map(t => t.trim()).filter(Boolean)) {
    const m = tok.match(/^(\d+)\s*[–-]\s*(\d+)$/)
    if (m) for (let i = +m[1]!; i <= +m[2]!; i++) ids.push(String(i))
    else ids.push(tok)
  }
  return ids
}

// the lights / fans a switchboard controls (a number can be two lights, e.g. a pair of ceiling lights)
export const switchedBy = (board: PlanElecPoint, points: PlanElecPoint[]) => {
  const ids = board.pt ? switchedIds(board.pt) : []
  // in the board's own order: lights by number, then the fan
  return ids.flatMap(id => points.filter(p => p.k !== 'switch' && p.pt === id))
}

// the switchboards that control a light / fan (some have two, e.g. at the door and by the bed)
export const boardsFor = (item: PlanElecPoint, points: PlanElecPoint[]) =>
  item.pt ? points.filter(p => p.k === 'switch' && p.pt && switchedIds(p.pt).includes(item.pt!)) : []

// "1–3, F1" → "wall light 1, wall light 2, …": what a switchboard's point numbers refer to
export function describeSwitched(pt: string, points: PlanElecPoint[]) {
  return switchedIds(pt).map((id) => {
    const e = points.find(p => p.pt === id && p.k !== 'switch')
    return e ? `${ELEC_KINDS[e.k].label.toLowerCase()} ${id}` : id
  })
}

export const WALL_NAME = { n: 'north', s: 'south', e: 'east', w: 'west' } as const
