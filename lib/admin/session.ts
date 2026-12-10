import "server-only"

import { cache } from "react"
import { redirect } from "next/navigation"

import { ROLE_HOME, type StaffRole } from "@/lib/admin/roles"
import type { Staff } from "@/lib/admin/staff"
import { backend, toMs } from "@/lib/backend"
import { deleteCookie, readSignedCookie, writeSignedCookie, type CookieScope } from "@/lib/signed-cookie"

/**
 * Staff sessions, owned by the backend (see auth.md, "Staff sign-in"). The
 * cookies hold only the token and the sign-in in progress, are sent only to
 * /admin, and never on cross-site requests.
 */

const SESSION_COOKIE = "ek_staff"
const SIGN_IN_COOKIE = "ek_staff_signin"
export const SIGN_IN_MINUTES = 10
const SCOPE: CookieScope = { path: "/admin", sameSite: "strict" }

type StaffSessionCookie = { token: string }

/** Password checked, second step not done yet. `signInId` is a secret. */
export type PendingSignIn = {
  signInId: string
  secondStep: "setup" | "code"
  expiresAt: number
}

export async function staffToken(): Promise<string | null> {
  return (await readSignedCookie<StaffSessionCookie>(SESSION_COOKIE))?.token ?? null
}

/**
 * The signed-in staff member, checked with the backend once per request.
 * null when signed out, expired, disabled, or ended by a role change or 2FA
 * reset (401). Throws when the backend can't be reached.
 */
export const getStaff = cache(async (): Promise<Staff | null> => {
  const token = await staffToken()
  if (!token) return null
  const res = await backend<Staff>("/auth/staff/me", { token })
  if (res.ok) return res.data
  if (res.status === 401) return null
  throw new Error(`Couldn't check the staff session (${res.error}).`)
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

export async function startStaffSession(token: string, expiresAt: string) {
  const seconds = Math.max(60, Math.floor(((toMs(expiresAt) ?? Date.now()) - Date.now()) / 1000))
  await writeSignedCookie(SESSION_COOKIE, { token } satisfies StaffSessionCookie, seconds, SCOPE)
}

export async function endStaffSession() {
  const token = await staffToken()
  if (token) await backend("/auth/staff/session", { method: "DELETE", token })
  await deleteCookie(SESSION_COOKIE, SCOPE)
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
