import "server-only"

import { randomInt, timingSafeEqual } from "node:crypto"
import { io } from "next/cache"

import { deliverLoginCode } from "@/lib/auth/deliver-code"

import {
  clearPendingLogin,
  getPendingLogin,
  savePendingLogin,
  startSession,
  type PendingLogin,
} from "@/lib/auth/session"
import { sign } from "@/lib/signed-cookie"
import { hasCompletedWelcome } from "@/lib/auth/profiles"

/**
 * Email login codes: a random 6-digit code per send. Only its hash is kept
 * (in the signed login cookie), so the code can't be read back from it.
 * Swap for the backend's send-code / verify-code endpoints when they exist.
 */

export const RESEND_AFTER_MS = 60_000
export const MAX_ATTEMPTS = 5
const CODE_TTL_MS = 10 * 60_000
const LOCK_MS = 15 * 60_000

function hashCode(email: string, code: string) {
  return sign(`login-code:${email}:${code}`)
}

function codeMatches(pending: PendingLogin, code: string) {
  if (!pending.codeHash) return false
  const given = Buffer.from(hashCode(pending.email, code))
  const expected = Buffer.from(pending.codeHash)
  return given.length === expected.length && timingSafeEqual(given, expected)
}

export type SendResult =
  | { ok: true }
  | { ok: false; reason: "too_soon"; retryInSeconds: number }
  | { ok: false; reason: "send_failed" }

export async function sendLoginCode(email: string, next: string | null): Promise<SendResult> {
  const now = Date.now()
  const pending = await getPendingLogin()

  if (pending?.email === email && now - pending.sentAt < RESEND_AFTER_MS) {
    return { ok: false, reason: "too_soon", retryInSeconds: Math.ceil((pending.sentAt + RESEND_AFTER_MS - now) / 1000) }
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0")
  try {
    await deliverLoginCode(email, code)
  } catch (error) {
    console.error("[login] could not send code", error)
    return { ok: false, reason: "send_failed" }
  }

  await savePendingLogin({
    email,
    next,
    codeHash: hashCode(email, code),
    sentAt: now,
    expiresAt: now + CODE_TTL_MS,
    // A new code doesn't lift a lock.
    attempts: pending?.email === email ? pending.attempts : 0,
    lockedUntil: pending?.email === email ? pending.lockedUntil : null,
  })
  return { ok: true }
}

export type VerifyResult =
  | { ok: true; next: string | null; firstLogin: boolean }
  | { ok: false; reason: "no_login" | "expired" }
  | { ok: false; reason: "wrong"; attemptsLeft: number }
  | { ok: false; reason: "locked"; retryInMinutes: number }

export async function verifyLoginCode(code: string): Promise<VerifyResult> {
  const now = Date.now()
  const pending = await getPendingLogin()
  if (!pending) return { ok: false, reason: "no_login" }

  if (pending.lockedUntil && now < pending.lockedUntil) {
    return { ok: false, reason: "locked", retryInMinutes: Math.ceil((pending.lockedUntil - now) / 60_000) }
  }
  if (now > pending.expiresAt) return { ok: false, reason: "expired" }

  if (!codeMatches(pending, code)) {
    const attempts = pending.attempts + 1
    const locked = attempts >= MAX_ATTEMPTS
    await savePendingLogin({ ...pending, attempts: locked ? 0 : attempts, lockedUntil: locked ? now + LOCK_MS : null })
    return locked
      ? { ok: false, reason: "locked", retryInMinutes: LOCK_MS / 60_000 }
      : { ok: false, reason: "wrong", attemptsLeft: MAX_ATTEMPTS - attempts }
  }

  await clearPendingLogin()
  await startSession({ email: pending.email })
  return { ok: true, next: pending.next, firstLogin: !hasCompletedWelcome(pending.email) }
}

export type LoginCodeStatus = {
  email: string
  resendAt: number
  serverNow: number
  lockedForMinutes: number
}

/** What the code-entry screen needs to show, or null if no login is in progress. */
export async function getLoginCodeStatus(): Promise<LoginCodeStatus | null> {
  const pending = await getPendingLogin()
  if (!pending) return null

  // Fresh time per request, never baked into a prerender.
  await io()
  const now = Date.now()
  const lockedMs = pending.lockedUntil ? pending.lockedUntil - now : 0
  return {
    email: pending.email,
    resendAt: pending.sentAt + RESEND_AFTER_MS,
    serverNow: now,
    lockedForMinutes: lockedMs > 0 ? Math.ceil(lockedMs / 60_000) : 0,
  }
}
