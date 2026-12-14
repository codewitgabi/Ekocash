import type { StaffRole } from "@/lib/admin/roles"

/** What each role can see, shown under the role pickers. */
export const ROLE_HINTS: Record<StaffRole, string> = {
  admin: "Admin: everything, including deliveries, orders, refunds, float, staff and settings.",
  reporting: "Reporting: sees reports only.",
}
