// Fire alarm detectors and piped-gas fittings — shared by the plan canvas and the page legend.
import type { PlanFfKind, PlanFireKind } from '~/types/floor-plan'

export const FIRE_CABLE_COLOR = '#d946ef' // as on the drawing: magenta dotted
export const GAS_PIPE_COLOR = '#eab308' // gas lines are painted yellow

// group: 'alarm' items sit on the ceiling and are drawn as discs; 'gas' items as rounded squares on the pipe or wall
export const FIRE_KINDS: Record<PlanFireKind, { label: string, hint: string, color: string, group: 'alarm' | 'gas' }> = {
  smoke: { label: 'Smoke detector', hint: 'On the ceiling, wired to the building\'s fire alarm', color: '#c026d3', group: 'alarm' },
  heat: { label: 'Heat detector', hint: 'Kitchen ceiling: reacts to heat, so cooking smoke won\'t trigger it', color: '#ea580c', group: 'alarm' },
  gas: { label: 'Gas leak detector', hint: 'LPG sensor on the wall, 300 mm above the platform', color: '#dc2626', group: 'alarm' },
  duct: { label: 'Gas supply', hint: 'Where the building\'s gas line enters the flat', color: '#a16207', group: 'gas' },
  valve: { label: 'Isolation valve', hint: 'Turns off gas to the whole flat', color: '#a16207', group: 'gas' },
  prs: { label: 'Pressure regulator', hint: 'PRS-3: brings line pressure down for the hob', color: '#a16207', group: 'gas' },
  meter: { label: 'Gas meter', hint: 'Mounted 5′5″ (1.65 m) above the floor', color: '#a16207', group: 'gas' },
  hob: { label: 'Hob gas point', hint: 'Where the stove connects, above the platform', color: '#a16207', group: 'gas' },
}

// Line icons on a 24 × 24 grid, drawn as white strokes (same style as COMM_ICON).
export const FIRE_ICON: Record<PlanFireKind, string> = {
  // smoke: three rising wavy lines
  smoke: 'M5 7.5c1.75-1.75 3.5 1.75 5.25 0s3.5 1.75 5.25 0 2.25-.5 3.5 0M5 12c1.75-1.75 3.5 1.75 5.25 0s3.5 1.75 5.25 0 2.25-.5 3.5 0M5 16.5c1.75-1.75 3.5 1.75 5.25 0s3.5 1.75 5.25 0 2.25-.5 3.5 0',
  // heat: flame
  heat: 'M12 2.5c.6 3-1.9 4.7-3.4 6.8C7.2 11.2 6 13 6 15.3A6 6 0 0 0 18 15.3c0-2.9-1.6-4.6-2.8-6-.3 1.6-1.2 2.6-2.4 2.9.6-3.1-.2-6.8-.8-9.7z',
  // gas leak: cylinder with a warning mark
  gas: 'M9.5 2h5M12 2v2.5M8 4.5h8a3 3 0 0 1 3 3V19a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3zM12 9v5M12 17.5h.01',
  // supply: pipe entering from the duct (arrow into a pipe stub)
  duct: 'M3 12h12M11 8l4 4-4 4M19 5v14',
  // valve: the standard bow-tie symbol with a handle
  valve: 'M3 8v8l9-4zM21 8v8l-9-4zM12 12V5M8.5 5h7',
  // regulator: pressure gauge
  prs: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 12l4.5-4.5M7.5 16.5h9',
  // meter: box with a counter window
  meter: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM7.5 7h9v4h-9zM9 15.5h.01M12 15.5h.01M15 15.5h.01',
  // hob: burner rings
  hob: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17zM12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z',
}

// ---- fire fighting: sprinklers, their mains, corridor extinguishers ----
export const FF_PIPE_COLOR = '#dc2626' // fire mains are painted red

export const FF_KINDS: Record<PlanFfKind, { label: string, hint: string, color: string, group: 'alarm' | 'gas' }> = {
  'sprinkler': { label: 'Sprinkler', hint: 'Wall-mounted: sprays water into the room if it gets too hot', color: '#0284c7', group: 'alarm' },
  'ext-co2': { label: 'CO₂ extinguisher', hint: '4.5 kg, in the corridor outside: for electrical fires', color: '#1f2937', group: 'gas' },
  'ext-water': { label: 'Water extinguisher', hint: '9 litres, in the corridor outside: for wood, paper, cloth', color: '#dc2626', group: 'gas' },
}

export const FF_ICON: Record<PlanFfKind, string> = {
  // sprinkler head: drop pipe, deflector, spray
  'sprinkler': 'M12 2v5M8.5 7h7l-1.5 3h-4zM7 13.5l-2 2.5M10.5 14.5l-.7 3.5M13.5 14.5l.7 3.5M17 13.5l2 2.5M5 20.5h.01M9.5 21.5h.01M14.5 21.5h.01M19 20.5h.01',
  // extinguisher: cylinder, valve and hose
  'ext-co2': 'M8.5 9.5a3.5 3.5 0 0 1 7 0V20a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2zM12 6V3M8.5 3h6M14.5 3c2.5 0 4.5 1.5 4.5 5v3',
  'ext-water': 'M8.5 9.5a3.5 3.5 0 0 1 7 0V20a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2zM12 6V3M8.5 3h6M14.5 3c2.5 0 4.5 1.5 4.5 5v3',
}

// one lookup for the legend icon component
export const SAFETY_KINDS = { ...FIRE_KINDS, ...FF_KINDS }
export const SAFETY_ICON: Record<PlanFireKind | PlanFfKind, string> = { ...FIRE_ICON, ...FF_ICON }
