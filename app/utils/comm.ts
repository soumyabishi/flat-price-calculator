// Communication outlets (phone, TV, internet, intercom) — shared by the plan canvas and the page legend.
import type { PlanCommKind } from '~/types/floor-plan'

export const COMM_KINDS: Record<PlanCommKind, { badge: string, label: string, hint: string, color: string }> = {
  tv: { badge: 'TV', label: 'TV outlet', hint: 'Cable / DTH point for the television', color: '#7c3aed' },
  lan: { badge: 'LAN', label: 'Internet (LAN) outlet', hint: 'Wired network point for Wi-Fi router, TV box or desk', color: '#0891b2' },
  tel: { badge: 'TEL', label: 'Telephone outlet', hint: 'Landline phone point', color: '#db2777' },
  int: { badge: 'INT', label: 'Intercom outlet', hint: 'Society intercom handset, Drawing room west wall', color: '#059669' },
}

export const COMM_ROUTE_COLOR = '#a855f7'
