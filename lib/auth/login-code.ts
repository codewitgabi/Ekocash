import "server-only"

import { backend, EMAIL_TIMEOUT_MS, isOutage, toMs } from "@/lib/backend"

import { clearPendingLogin, getPendingLogin, savePendingLogin, startSession } from "@/lib/auth/session"

/**
 * Email login codes, made, emailed and checked by the backend (see auth.md,
 * "Customer sign-in by code"). The backend also checks the bot-check token.
 */

type Sent = { loginId: string; resendAt: string; expiresAt: string; serverNow: string }
type Verified = { token: string; expiresAt: string; profileComplete: boolean }

export type SendResult =
  | { ok: true }
  | { ok: false; reason: "invalid_email" | "bot_check" | "send_failed" | "unavailable" }
  | { ok: false; reason: "too_soon"; retryInSeconds: number }

function sendFailure(res: { error: string; status: number } & Record<string, unknown>): Exclude<SendResult, { ok: true }> {
  switch (res.error) {
    case "invalid_email":
      return { ok: false, reason: "invalid_email" }
    case "bot_check_failed":
      return { ok: false, reason: "bot_check" }
    case "too_soon":
      return { ok: false, reason: "too_soon", retryInSeconds: Number(res.retryInSeconds) || 60 }
    case "send_failed":
      return { ok: false, reason: "send_failed" }
    default:
      return { ok: false, reason: "unavailable" }
  }
}

export async function sendLoginCode(email: string, next: string | null, turnstileToken: string | null): Promise<SendResult> {
  const res = await backend<Sent>("/auth/customer/login-codes", {
    method: "POST",
    timeoutMs: EMAIL_TIMEOUT_MS,
    body: { email, ...(turnstileToken ? { turnstileToken } : {}) },
  })
  if (!res.ok) return sendFailure(res)
  await savePendingLogin({ loginId: res.data.loginId, email, next })
  return { ok: true }
}

export type ResendResult =
  | { ok: true; resendAt: number; serverNow: number }
  | Exclude<SendResult, { ok: true }>
  | { ok: false; reason: "no_login" }

export async function resendLoginCode(turnstileToken: string | null): Promise<ResendResult> {
  const pending = await getPendingLogin()
  if (!pending) return { ok: false, reason: "no_login" }
  const res = await backend<{ resendAt: string; serverNow: string }>(`/auth/customer/login-codes/${encodeURIComponent(pending.loginId)}/resend`, {
    method: "POST",
    timeoutMs: EMAIL_TIMEOUT_MS,
    body: turnstileToken ? { turnstileToken } : {},
  })
  if (res.ok) return { ok: true, resendAt: toMs(res.data.resendAt)!, serverNow: toMs(res.data.serverNow)! }
  if (res.error === "not_found") return { ok: false, reason: "no_login" }
  return sendFailure(res)
}

export type VerifyResult =
  | { ok: true; next: string | null; firstLogin: boolean }
  | { ok: false; reason: "no_login" | "expired" | "unavailable" }
  | { ok: false; reason: "wrong"; attemptsLeft: number }
  | { ok: false; reason: "locked"; retryInMinutes: number }

export async function verifyLoginCode(code: string): Promise<VerifyResult> {
  const pending = await getPendingLogin()
  if (!pending) return { ok: false, reason: "no_login" }

  const res = await backend<Verified>(`/auth/customer/login-codes/${encodeURIComponent(pending.loginId)}/verify`, {
    method: "POST",
    body: { code },
  })
  if (res.ok) {
    await clearPendingLogin()
    await startSession(res.data.token, res.data.expiresAt)
    return { ok: true, next: pending.next, firstLogin: !res.data.profileComplete }
  }
  // A 401 here is a wrong code, not a lost session: this call has no token.
  switch (res.error) {
    case "wrong_code":
      return { ok: false, reason: "wrong", attemptsLeft: Number(res.attemptsLeft) || 0 }
    case "locked":
      return { ok: false, reason: "locked", retryInMinutes: Number(res.retryInMinutes) || 15 }
    case "expired":
      return { ok: false, reason: "expired" }
    case "not_found":
      return { ok: false, reason: "no_login" }
    default:
      return { ok: false, reason: "unavailable" }
  }
}

export type LoginCodeStatus = {
  email: string
  resendAt: number
  serverNow: number
  lockedForMinutes: number
}

/**
 * What the code-entry screen needs to show. null if no login is in progress,
 * or the backend no longer knows it (used, replaced or over an hour old).
 * Throws when the backend can't be reached, so the page shows "try again".
 */
export async function getLoginCodeStatus(): Promise<LoginCodeStatus | null> {
  const pending = await getPendingLogin()
  if (!pending) return null
  const res = await backend<{ email: string; resendAt: string; serverNow: string; lockedUntil: string | null }>(
    `/auth/customer/login-codes/${encodeURIComponent(pending.loginId)}`
  )
  if (!res.ok) {
    if (isOutage(res)) throw new Error(`Couldn't load the login (${res.error}).`)
    return null
  }
  const serverNow = toMs(res.data.serverNow)!
  const lockedUntil = toMs(res.data.lockedUntil)
  return {
    email: res.data.email,
    resendAt: toMs(res.data.resendAt)!,
    serverNow,
    lockedForMinutes: lockedUntil && lockedUntil > serverNow ? Math.ceil((lockedUntil - serverNow) / 60_000) : 0,
  }
}
