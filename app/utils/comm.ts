// Communication outlets (phone, TV, internet, intercom) — shared by the plan canvas and the page legend.
import type { PlanCommKind } from '~/types/floor-plan'

export const COMM_KINDS: Record<PlanCommKind, { badge: string, label: string, hint: string, color: string }> = {
  tv: { badge: 'TV', label: 'TV outlet', hint: 'Cable / DTH point for the television', color: '#7c3aed' },
  lan: { badge: 'LAN', label: 'Internet (LAN) outlet', hint: 'Wired network point for Wi-Fi router, TV box or desk', color: '#0891b2' },
  tel: { badge: 'TEL', label: 'Telephone outlet', hint: 'Landline phone point', color: '#db2777' },
  int: { badge: 'INT', label: 'Intercom outlet', hint: 'Society intercom handset, Drawing room west wall', color: '#059669' },
}

export const COMM_ROUTE_COLOR = '#a855f7'
export const COMM_JUNCTION_FILL = '#2e1065'

// Line icons on a 24 × 24 grid (in the style of Lucide, ISC licence), drawn as white strokes with round ends.
// Used as Path2D on the canvas and as <path> in the legend, so both always match.
export const COMM_ICON_STROKE = 2.2
export const COMM_ICON: Record<PlanCommKind | 'junction', string> = {
  // television: wide screen with "TV" on it, base bar below
  tv: 'M3.5 4h17a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 16.5v-11A1.5 1.5 0 0 1 3.5 4zM7.6 8.5h3.6M9.4 8.5v5M12.6 8.5l1.9 5 1.9-5M7 21h10',
  // internet (LAN): network wall port with its four contacts
  lan: 'M15 20l3-3h2a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2l3 3zM6 8v1M10 8v1M14 8v1M18 8v1',
  // telephone handset
  tel: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
  // intercom / door phone: handset hung beside a wall panel with speaker and call buttons
  int: 'M4.25 4a1.75 1.75 0 0 1 1.75 1.75v12.5a1.75 1.75 0 0 1-3.5 0V5.75A1.75 1.75 0 0 1 4.25 4zM11 2h8.5a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM15.25 5.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5zM13 15.5h.01M17.5 15.5h.01M13 18.5h.01M17.5 18.5h.01',
  // junction box: square box with corner screws and cables leaving on every side
  junction: 'M7 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8.6 7.5a1.1 1.1 0 1 0 0 2.2a1.1 1.1 0 1 0 0-2.2zM15.4 7.5a1.1 1.1 0 1 0 0 2.2a1.1 1.1 0 1 0 0-2.2zM8.6 14.3a1.1 1.1 0 1 0 0 2.2a1.1 1.1 0 1 0 0-2.2zM15.4 14.3a1.1 1.1 0 1 0 0 2.2a1.1 1.1 0 1 0 0-2.2zM12 1.5V5M12 19v3.5M1.5 12H5M19 12h3.5',
}
