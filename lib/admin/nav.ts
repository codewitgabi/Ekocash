import {
  BanIcon,
  ChartColumnIcon,
  CoinsIcon,
  LayoutDashboardIcon,
  ListChecksIcon,
  ReceiptTextIcon,
  RotateCcwIcon,
  ScaleIcon,
  ScrollTextIcon,
  SettingsIcon,
  ShieldAlertIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

import type { StaffRole } from "@/lib/admin/roles"

/** Console sidebar. Each page also checks the role itself; this only hides links. */
export type AdminNavItem = { href: string; label: string; icon: LucideIcon; roles: StaffRole[] }

export const ADMIN_NAV: AdminNavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboardIcon, roles: ["admin"] },
  { href: "/admin/queue", label: "Delivery queue", icon: ListChecksIcon, roles: ["admin", "operator"] },
  { href: "/admin/review", label: "Risk review", icon: ShieldAlertIcon, roles: ["admin"] },
  { href: "/admin/orders", label: "Orders", icon: ReceiptTextIcon, roles: ["admin", "operator"] },
  { href: "/admin/refunds", label: "Refunds", icon: RotateCcwIcon, roles: ["admin"] },
  { href: "/admin/float", label: "Float", icon: CoinsIcon, roles: ["admin"] },
  { href: "/admin/reconciliation", label: "Reconciliation", icon: ScaleIcon, roles: ["admin"] },
  { href: "/admin/reports", label: "Reports", icon: ChartColumnIcon, roles: ["admin", "reporting"] },
  { href: "/admin/blocklist", label: "Blocklist", icon: BanIcon, roles: ["admin"] },
  { href: "/admin/audit", label: "Audit log", icon: ScrollTextIcon, roles: ["admin"] },
  { href: "/admin/staff", label: "Staff", icon: UsersIcon, roles: ["admin"] },
  { href: "/admin/settings", label: "Settings", icon: SettingsIcon, roles: ["admin"] },
]

export function navFor(role: StaffRole): AdminNavItem[] {
  return ADMIN_NAV.filter((item) => item.roles.includes(role))
}
