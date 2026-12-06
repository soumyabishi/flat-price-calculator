// Interior plans: shared by the plan canvas, the floor-plan page and the room pages.
import type { InteriorOption, InteriorPointKind, RoomInterior } from '~/types/floor-plan'
import interiorsJson from '~/data/interiors.json'

export const INTERIORS = interiorsJson as unknown as Record<string, RoomInterior>

// the option you've picked for each room that has an interior plan
export function chosenInteriors(): Record<string, InteriorOption> {
  const out: Record<string, InteriorOption> = {}
  for (const [id, r] of Object.entries(INTERIORS)) {
    const o = r.options.find(o => o.id === r.chosen) ?? r.options[0]
    if (o) out[id] = o
  }
  return out
}

export const POINT_KINDS: Record<InteriorPointKind, { label: string, hint: string, color: string }> = {
  keep: { label: 'Stays', hint: 'Existing point that stays where it is', color: '#64748b' },
  move: { label: 'Move', hint: 'Existing point to relocate', color: '#dc2626' },
  new: { label: 'New', hint: 'Where a moved or new point goes', color: '#16a34a' },
  light: { label: 'Reuse', hint: 'Existing point, put to a new use', color: '#d97706' },
}

export const INTERIOR_FILL = { light: '#efe4d2', dark: '#4a4034' }
export const INTERIOR_EDGE = { light: '#a8916f', dark: '#a8916f' }
