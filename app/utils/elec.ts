// Lights, fans, switchboards and sockets — shared by the plan canvas and the page legend.
import type { PlanElecKind, PlanElecPoint } from '~/types/floor-plan'

export type ElecGroup = 'light' | 'fan' | 'control' | 'power'

export const ELEC_GROUP_COLOR: Record<ElecGroup, string> = {
  light: '#d97706',
  fan: '#0284c7',
  control: '#6366f1',
  power: '#dc2626',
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
  socket: { label: 'Plug socket', hint: '6 A socket for appliances', group: 'power' },
  db: { label: 'Distribution board', hint: 'MCB box — trips and main switch', group: 'control' },
  bell: { label: 'Bell push', hint: 'Outside the main door', group: 'control' },
  buzzer: { label: 'Door bell buzzer', hint: 'Rings inside the flat', group: 'control' },
}

export const elecColor = (k: PlanElecKind) => ELEC_GROUP_COLOR[ELEC_KINDS[k].group]

// "1–3, F1" → "Wall light 1, Ceiling light 2, …": what a switchboard's point numbers refer to
export function describeSwitched(pt: string, points: PlanElecPoint[]) {
  const ids: string[] = []
  for (const tok of pt.split(',').map(t => t.trim()).filter(Boolean)) {
    const m = tok.match(/^(\d+)\s*[–-]\s*(\d+)$/)
    if (m) for (let i = +m[1]!; i <= +m[2]!; i++) ids.push(String(i))
    else ids.push(tok)
  }
  return ids.map((id) => {
    const e = points.find(p => p.pt === id && p.k !== 'switch')
    return e ? `${ELEC_KINDS[e.k].label.toLowerCase()} ${id}` : id
  })
}
