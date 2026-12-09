import "server-only"

import { getProfile, updateProfile } from "@/lib/auth/profiles"
import { deleteCookie, readSignedCookie, writeSignedCookie } from "@/lib/signed-cookie"

/**
 * Customer session and in-progress login, both kept in signed cookies.
 * When the backend owns the session, swap these helpers for its API: pages
 * and actions only use the functions below.
 */

const SESSION_COOKIE = "ek_session"
const LOGIN_COOKIE = "ek_login"
const SESSION_DAYS = 30

export type Session = {
  email: string
  /** The profile's sessionVersion when this session started. */
  v: number
}

/** A login that has sent a code but not been verified yet. */
export type PendingLogin = {
  email: string
  /** Where to go after logging in. Already checked by safeNextPath(). */
  next: string | null
  /** HMAC of the code, never the code itself. */
  codeHash: string
  sentAt: number
  expiresAt: number
  attempts: number
  lockedUntil: number | null
}

/** The signed-in customer, unless they've since logged out of all devices. */
export async function getSession(): Promise<Session | null> {
  const session = await readSignedCookie<Session>(SESSION_COOKIE)
  if (!session) return null
  const current = getProfile(session.email)?.sessionVersion ?? 0
  return (session.v ?? 0) === current ? session : null
}

export function startSession(email: string) {
  const session: Session = { email, v: getProfile(email)?.sessionVersion ?? 0 }
  return writeSignedCookie(SESSION_COOKIE, session, SESSION_DAYS * 24 * 60 * 60)
}

/** Ends every session for this customer, on every device, including this one. */
export async function endAllSessions(email: string) {
  const profile = getProfile(email)
  if (profile) updateProfile(email, { sessionVersion: profile.sessionVersion + 1 })
  await deleteCookie(SESSION_COOKIE)
}

export function endSession() {
  return deleteCookie(SESSION_COOKIE)
}

export function getPendingLogin() {
  return readSignedCookie<PendingLogin>(LOGIN_COOKIE)
}

export function savePendingLogin(pending: PendingLogin) {
  // Outlives the code itself so "locked" and "expired" can still be shown.
  return writeSignedCookie(LOGIN_COOKIE, pending, 60 * 60)
}

export function clearPendingLogin() {
  return deleteCookie(LOGIN_COOKIE)
}
