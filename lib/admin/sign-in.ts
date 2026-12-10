import "server-only"

import { clearPendingSignIn, readPendingSignIn, savePendingSignIn, startStaffSession, type PendingSignIn } from "@/lib/admin/session"
import type { Staff } from "@/lib/admin/staff"
import { backend, isOutage, toMs, type BackendError } from "@/lib/backend"

/**
 * Staff sign-in against the backend (see auth.md, "Staff sign-in"): email
 * and password, then an authenticator or backup code. The first sign-in sets
 * up the authenticator. The backend writes the audit entries.
 */

type Signed = { token: string; expiresAt: string; staff: Staff }

export type PasswordResult =
  | { ok: true }
  | { ok: false; reason: "wrong" | "bot_check" | "unavailable" }
  | { ok: false; reason: "locked"; retryInMinutes: number }

/**
 * Checks email + password; on success starts the second step. The backend
 * also verifies the bot-check token, the only place it's checked: a token
 * works once, so the frontend must never verify it as well
 * (staff-signin-bot-check-handoff.md).
 */
export async function checkPassword(email: string, password: string, turnstileToken: string | null): Promise<PasswordResult> {
  const res = await backend<{ signInId: string; expiresAt: string; secondStep: "setup" | "code" }>("/auth/staff/sign-ins", {
    method: "POST",
    body: { email, password, ...(turnstileToken ? { turnstileToken } : {}) },
  })
  if (res.ok) {
    await savePendingSignIn({
      signInId: res.data.signInId,
      secondStep: res.data.secondStep,
      expiresAt: toMs(res.data.expiresAt) ?? Date.now() + 10 * 60_000,
    })
    return { ok: true }
  }
  if (res.error === "locked") return { ok: false, reason: "locked", retryInMinutes: Number(res.retryInMinutes) || 15 }
  if (res.error === "wrong_credentials") return { ok: false, reason: "wrong" }
  if (res.error === "bot_check_failed") return { ok: false, reason: "bot_check" }
  return { ok: false, reason: "unavailable" }
}

/** The sign-in waiting for its second step, if it hasn't expired. */
export async function getPendingSignIn(now: number): Promise<PendingSignIn | null> {
  const pending = await readPendingSignIn()
  return pending && now < pending.expiresAt ? pending : null
}

const path = (pending: PendingSignIn, rest = "") => `/auth/staff/sign-ins/${encodeURIComponent(pending.signInId)}${rest}`

export type SetupDetails = { uri: string; secret: string; email: string }

/**
 * The authenticator secret to scan; the same one comes back until a code
 * from it is confirmed. null once setup is done or the sign-in is over (the
 * backend says `expired` for both): the page then offers Continue, and
 * /complete tells the two apart.
 */
export async function startTotpSetup(pending: PendingSignIn): Promise<SetupDetails | null> {
  const res = await backend<{ otpauthUri: string; secret: string; email: string }>(path(pending, "/setup"))
  if (res.ok) return { uri: res.data.otpauthUri, secret: res.data.secret, email: res.data.email }
  if (isOutage(res)) throw new Error(`Couldn't load the authenticator setup (${res.error}).`)
  return null
}

type CodeFailure =
  | { ok: false; reason: "expired" | "unavailable" }
  | { ok: false; reason: "wrong"; attemptsLeft: number }
  | { ok: false; reason: "locked"; retryInMinutes: number }

function codeFailure(res: BackendError): CodeFailure {
  switch (res.error) {
    case "wrong_code":
      return { ok: false, reason: "wrong", attemptsLeft: Number(res.attemptsLeft) || 0 }
    case "locked":
      return { ok: false, reason: "locked", retryInMinutes: Number(res.retryInMinutes) || 15 }
    case "expired":
    case "not_found":
      return { ok: false, reason: "expired" }
    default:
      return { ok: false, reason: "unavailable" }
  }
}

export type SetupResult = { ok: true; backupCodes: string[] } | CodeFailure

/** Confirms the first authenticator code and gets the backup codes. Doesn't sign in yet: they're shown first. */
export async function confirmTotpSetup(code: string): Promise<SetupResult> {
  const pending = await getPendingSignIn(Date.now())
  if (!pending) return { ok: false, reason: "expired" }
  const res = await backend<{ backupCodes: string[] }>(path(pending, "/setup"), { method: "POST", body: { code } })
  // No cookie write here: that would re-render the page and hide the backup codes.
  if (!res.ok) return codeFailure(res)
  return { ok: true, backupCodes: res.data.backupCodes }
}

async function signedIn(data: Signed): Promise<Staff> {
  await clearPendingSignIn()
  await startStaffSession(data.token, data.expiresAt)
  return data.staff
}

/** After the backup codes were shown: signs in the sign-in that set up the authenticator. null if it can't. */
export async function finishSetup(): Promise<Staff | null> {
  const pending = await getPendingSignIn(Date.now())
  if (!pending) return null
  const res = await backend<Signed>(path(pending, "/complete"), { method: "POST" })
  return res.ok ? signedIn(res.data) : null
}

export type SecondStepResult = { ok: true; staff: Staff; backupCodesLeft: number | null } | CodeFailure

/** Checks an authenticator code or a backup code, then signs in. */
export async function verifySecondStep(kind: "app" | "backup", code: string): Promise<SecondStepResult> {
  const pending = await getPendingSignIn(Date.now())
  if (!pending) return { ok: false, reason: "expired" }
  const res = await backend<Signed & { backupCodesLeft?: number }>(path(pending, "/verify"), {
    method: "POST",
    body: { method: kind, code },
  })
  if (!res.ok) return codeFailure(res)
  return { ok: true, staff: await signedIn(res.data), backupCodesLeft: res.data.backupCodesLeft ?? null }
}
