/** Staff roles. Shared by server and client code, so no server imports here. */

export type StaffRole = "admin" | "reporting"

export const ROLE_LABELS: Record<StaffRole, string> = {
  admin: "Admin",
  reporting: "Reporting",
}

/** Where each role lands after signing in, and when a page isn't theirs. */
export const ROLE_HOME: Record<StaffRole, string> = {
  admin: "/admin",
  reporting: "/admin/reports",
}

/** Accounts can still carry a role the console no longer has, such as the retired "operator". */
export function isStaffRole(role: unknown): role is StaffRole {
  return typeof role === "string" && Object.hasOwn(ROLE_HOME, role)
}

/** The role's home page; a role the console doesn't know goes back to sign-in with an explanation. */
export function roleHome(role: string): string {
  return isStaffRole(role) ? ROLE_HOME[role] : "/admin/login?reason=no_access"
}

export function roleLabel(role: string): string {
  return isStaffRole(role) ? ROLE_LABELS[role] : "No console access"
}
