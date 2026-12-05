// Split ACs and geysers — shared by the plan canvas and the page legend.
import type { PlanAcKind } from '~/types/floor-plan'

export const AC_CONDUIT_COLOR = '#f97316'

export const AC_KINDS: Record<PlanAcKind, { label: string, hint: string, color: string }> = {
  ac: { label: 'AC indoor unit', hint: 'Split AC, high on the wall next to its switch', color: '#0ea5e9' },
  acsw: { label: 'AC switch', hint: '20 A switch for the AC, where its power conduit ends', color: '#0ea5e9' },
  odu: { label: 'AC outdoor unit', hint: 'Space for the outdoor units on the ODU ledge outside', color: '#475569' },
  geyser: { label: 'Geyser', hint: '16 A geyser socket on the toilet wall', color: '#e11d48' },
  gsw: { label: 'Geyser switch', hint: '16 A switch outside the toilet', color: '#e11d48' },
}

// Line icons on a 24 × 24 grid, drawn as white strokes (same style as the other layers).
export const AC_ICON: Record<PlanAcKind, string> = {
  // indoor split unit with air flowing down
  ac: 'M3 5h18a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM5.5 10h13M7.5 16.5l-1.5 3M12 16.5V20M16.5 16.5l1.5 3',
  // switch plate with a big rocker (same plate as the geyser switch)
  acsw: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9.5 7h5v10h-5zM9.5 12h5',
  // outdoor unit: box with a fan
  odu: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM10 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7zM10 12h.01M17 8.5v7',
  // water heater: tank with a drop and two pipes
  geyser: 'M7 2.5h10a2 2 0 0 1 2 2V16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.5a2 2 0 0 1 2-2zM9.5 18v3.5M14.5 18v3.5M12 6.5c-1.6 2.1-2.6 3.3-2.6 4.6a2.6 2.6 0 0 0 5.2 0c0-1.3-1-2.5-2.6-4.6z',
  // switch plate with a big rocker
  gsw: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9.5 7h5v10h-5zM9.5 12h5',
}
