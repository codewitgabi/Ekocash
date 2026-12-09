import "server-only"

import { deleteCookie, readSignedCookie, writeSignedCookie } from "@/lib/signed-cookie"

/**
 * Customer session and in-progress login, both kept in signed cookies.
 * When the backend owns the session, swap these helpers for its API: pages
 * and actions only use the functions below.
 */

const SESSION_COOKIE = "ek_session"
const LOGIN_COOKIE = "ek_login"
const SESSION_DAYS = 30

export type Session = { email: string }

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

export function getSession() {
  return readSignedCookie<Session>(SESSION_COOKIE)
}

export function startSession(session: Session) {
  return writeSignedCookie(SESSION_COOKIE, session, SESSION_DAYS * 24 * 60 * 60)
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
