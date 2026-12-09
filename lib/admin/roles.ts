/** Staff roles. Shared by server and client code, so no server imports here. */

export type StaffRole = "admin" | "operator" | "reporting"

export const ROLE_LABELS: Record<StaffRole, string> = {
  admin: "Admin",
  operator: "Operator",
  reporting: "Reporting",
}

/** Where each role lands after signing in, and when a page isn't theirs. */
export const ROLE_HOME: Record<StaffRole, string> = {
  admin: "/admin",
  operator: "/admin/queue",
  reporting: "/admin/reports",
}
