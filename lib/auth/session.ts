import "server-only"

import { cache } from "react"

import { backend, toMs } from "@/lib/backend"
import { deleteCookie, readSignedCookie, writeSignedCookie } from "@/lib/signed-cookie"

/**
 * Customer session and in-progress login. The backend owns sessions; the
 * browser holds only the token, in an httpOnly signed cookie.
 */

const SESSION_COOKIE = "ek_session"
const LOGIN_COOKIE = "ek_login"
const LOGIN_COOKIE_SECONDS = 60 * 60

type SessionCookie = { token: string }

export type Session = {
  email: string
  /** First login (18+, terms) is done. */
  profileComplete: boolean
  token: string
}

/** A login that has sent a code but not been verified yet. `loginId` is a secret: it reveals the email. */
export type PendingLogin = {
  loginId: string
  email: string
  /** Where to go after logging in. Already checked by safeNextPath(). */
  next: string | null
}

async function sessionToken(): Promise<string | null> {
  return (await readSignedCookie<SessionCookie>(SESSION_COOKIE))?.token ?? null
}

/**
 * The signed-in customer, checked with the backend once per request. null
 * when signed out or the session has ended (401). Throws when the backend
 * can't be reached, so a signed-in page shows "try again" instead of
 * quietly signing the person out.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = await sessionToken()
  if (!token) return null
  const res = await backend<{ email: string; profileComplete: boolean }>("/auth/customer/session", { token })
  if (res.ok) return { email: res.data.email, profileComplete: res.data.profileComplete, token }
  if (res.status === 401) return null
  throw new Error(`Couldn't check the session (${res.error}).`)
})

/** Like getSession(), but treats an unreachable backend as signed out. For headers and prefills. */
export async function peekSession(): Promise<Session | null> {
  try {
    return await getSession()
  } catch {
    return null
  }
}

export async function startSession(token: string, expiresAt: string) {
  const seconds = Math.max(60, Math.floor(((toMs(expiresAt) ?? Date.now()) - Date.now()) / 1000))
  await writeSignedCookie(SESSION_COOKIE, { token } satisfies SessionCookie, seconds)
}

/** Ends the session on this device only. */
export async function endSession() {
  const token = await sessionToken()
  if (token) await backend("/auth/customer/session", { method: "DELETE", token })
  await deleteCookie(SESSION_COOKIE)
}

/** Ends every session for this customer, on every device, including this one. */
export async function endAllSessions() {
  const token = await sessionToken()
  if (token) await backend("/auth/customer/sessions/revoke-all", { method: "POST", token })
  await deleteCookie(SESSION_COOKIE)
}

/** Clears a session the backend has already ended (only where cookies can be written: actions, route handlers). */
export function forgetSession() {
  return deleteCookie(SESSION_COOKIE)
}

export function getPendingLogin() {
  return readSignedCookie<PendingLogin>(LOGIN_COOKIE)
}

export function savePendingLogin(pending: PendingLogin) {
  // The backend forgets a login after an hour; the cookie lasts as long.
  return writeSignedCookie(LOGIN_COOKIE, pending, LOGIN_COOKIE_SECONDS)
}

export function clearPendingLogin() {
  return deleteCookie(LOGIN_COOKIE)
}
