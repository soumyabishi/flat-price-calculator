// Plumbing fixtures and shafts — shared by the plan canvas and the page legend.
import type { PlanWaterKind } from '~/types/floor-plan'

export const WATER_KINDS: Record<PlanWaterKind, { label: string, hint: string, color: string }> = {
  ewc: { label: 'Western WC', hint: 'Toilet (EWC), with the soil pipe to the shaft', color: '#0d9488' },
  hf: { label: 'Health faucet', hint: 'Hand spray beside the WC', color: '#14b8a6' },
  wb: { label: 'Wash basin', hint: 'Hot and cold water, waste to the floor trap', color: '#0891b2' },
  sh: { label: 'Shower', hint: 'Hot and cold mixer with an overhead shower', color: '#2563eb' },
  ft: { label: 'Floor trap', hint: 'Floor drain: the floor slopes to this point', color: '#78716c' },
  ks: { label: 'Kitchen sink', hint: 'Water point and drain for the sink', color: '#0891b2' },
  aqp: { label: 'Water purifier point', hint: 'Water connection for an RO / Aquaguard', color: '#06b6d4' },
  wm: { label: 'Washing machine', hint: 'Water inlet and drain', color: '#7c3aed' },
  dw: { label: 'Dishwasher', hint: 'Water inlet and drain', color: '#7c3aed' },
  meter: { label: 'Water meter', hint: 'With the ball valve that shuts off the whole flat', color: '#1d4ed8' },
  shaft: { label: 'Plumbing shaft', hint: 'Vertical duct where the flat\'s pipes join the building\'s', color: '#57534e' },
}

// Line icons on a 24 × 24 grid, drawn as white strokes (same style as the other layers).
export const WATER_ICON: Record<PlanWaterKind, string> = {
  // toilet: cistern + bowl on a foot
  ewc: 'M5 3h6v6H5zM4 9h16c0 4.4-3.6 8-8 8l1 4H8l1-4.3C6.2 15.8 4 12.7 4 9z',
  // health faucet: spray head on a hose
  hf: 'M3 7h7l2.5 3v3H8L7 10H3zM12.5 12c3 0 5 2 5 5v4',
  // basin with a tap
  wb: 'M3 11h18a8 8 0 0 1-8 7h-2a8 8 0 0 1-8-7zM12 11V6a2 2 0 0 1 2-2h2',
  // shower head with drops
  sh: 'M3 3l3 3M5.5 8.5a6 6 0 0 1 9-3l-6 6a6 6 0 0 1-3-3zM12 14h.01M15 13h.01M13 17h.01M17 16h.01M16 20h.01M20 19h.01',
  // floor trap: round grate
  ft: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM7 8.5h10M5.5 12h13M7 15.5h10',
  // sink with a tap
  ks: 'M3 10h18v5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM12 10V5a2 2 0 0 1 4 0',
  // water purifier: drop
  aqp: 'M12 3c3 4 6 7 6 10.5a6 6 0 0 1-12 0C6 10 9 7 12 3zM9.5 14.5h5',
  // washing machine: drum
  wm: 'M5 3h14a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM12 9.5a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM7.5 6h.01M10.5 6h.01',
  // dishwasher: racks
  dw: 'M5 3h14a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM4 8h16M7.5 5.5h.01M8 13h8M8 16.5h8',
  // meter on a pipe
  meter: 'M12 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12zM2 12h4M18 12h4M12 12l2.5-2.5',
  // shaft: duct with pipes going down
  shaft: 'M5 3h14v18H5zM12 7v9M8.5 12.5L12 16l3.5-3.5',
}
