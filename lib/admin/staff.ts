import type { StaffRole } from "@/lib/admin/roles"

/** A signed-in staff member, as GET /auth/staff/me returns them (see auth.md). */
export type Staff = {
  id: string
  name: string
  email: string
  role: StaffRole
}

/** A row of the staff list (GET /staff). */
export type StaffListItem = Staff & {
  active: boolean
  twoFactorSetUp: boolean
  lastLoginAt: number | null
  createdAt: number
}
