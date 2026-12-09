import "server-only"

import { cache } from "react"
import { redirect } from "next/navigation"

import { ROLE_HOME, type StaffRole } from "@/lib/admin/roles"
import { findStaff, type Staff } from "@/lib/admin/staff"
import { deleteCookie, readSignedCookie, writeSignedCookie, type CookieScope } from "@/lib/signed-cookie"

/**
 * Staff sessions, separate from customer sessions. The cookies are only sent
 * to /admin and never on cross-site requests. When the backend owns staff
 * sessions, swap these helpers for its API.
 */

const SESSION_COOKIE = "ek_staff"
const SIGN_IN_COOKIE = "ek_staff_signin"
const SESSION_HOURS = 12
export const SIGN_IN_MINUTES = 10
const SCOPE: CookieScope = { path: "/admin", sameSite: "strict" }

type StaffSession = { id: string; v: number }

/** Password checked, second step not done yet. */
export type PendingSignIn = {
  id: string
  /** Random per sign-in; ties authenticator setup to this sign-in. */
  nonce: string
  expiresAt: number
}

/** The signed-in staff member, or null. Once per request. */
export const getStaff = cache(async (): Promise<Staff | null> => {
  const session = await readSignedCookie<StaffSession>(SESSION_COOKIE)
  if (!session) return null
  const staff = await findStaff(session.id)
  if (!staff || !staff.active || staff.sessionVersion !== session.v) return null
  return staff
})

/**
 * The signed-in staff member, if their role may see this page. Signed out:
 * to the login page. Wrong role: to their own home page.
 */
export async function requireStaff(roles?: StaffRole[]): Promise<Staff> {
  const staff = await getStaff()
  if (!staff) redirect("/admin/login")
  if (roles && !roles.includes(staff.role)) redirect(ROLE_HOME[staff.role])
  return staff
}

export function startStaffSession(staff: Staff) {
  return writeSignedCookie(SESSION_COOKIE, { id: staff.id, v: staff.sessionVersion } satisfies StaffSession, SESSION_HOURS * 60 * 60, SCOPE)
}

export function endStaffSession() {
  return deleteCookie(SESSION_COOKIE, SCOPE)
}

export function readPendingSignIn() {
  return readSignedCookie<PendingSignIn>(SIGN_IN_COOKIE)
}

export function savePendingSignIn(pending: PendingSignIn) {
  return writeSignedCookie(SIGN_IN_COOKIE, pending, SIGN_IN_MINUTES * 60, SCOPE)
}

export function clearPendingSignIn() {
  return deleteCookie(SIGN_IN_COOKIE, SCOPE)
}
