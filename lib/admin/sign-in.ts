import "server-only"

import { randomUUID } from "node:crypto"

import { recordAudit } from "@/lib/admin/audit"
import { findBackupCode, newBackupCodes } from "@/lib/admin/backup-codes"
import { decoyHash, passwordMatches } from "@/lib/admin/password"
import {
  SIGN_IN_MINUTES,
  clearPendingSignIn,
  readPendingSignIn,
  savePendingSignIn,
  startStaffSession,
} from "@/lib/admin/session"
import { findStaff, findStaffByEmail, updateStaff, type Staff } from "@/lib/admin/staff"
import { formatSecret, matchTotp, newTotpSecret, totpUri } from "@/lib/admin/totp"

/**
 * Staff sign-in: email + password, then an authenticator code or a backup
 * code. First sign-in sets up the authenticator. Stand-in until the backend
 * owns staff sign-in: pages and actions only use the functions below.
 */

const MAX_FAILS = 5
const LOCK_MS = 15 * 60_000
const ISSUER = "Ekocash Admin"

const actor = (staff: Staff) => ({ id: staff.id, name: staff.name })
const minutesUntil = (at: number, now: number) => Math.max(1, Math.ceil((at - now) / 60_000))

export type PasswordResult = { ok: true } | { ok: false; reason: "wrong" } | { ok: false; reason: "locked"; retryInMinutes: number }

/** Checks email + password; on success starts the second step. */
export async function checkPassword(email: string, password: string): Promise<PasswordResult> {
  const now = Date.now()
  const staff = await findStaffByEmail(email)

  if (!staff || !staff.active) {
    // Same work as a real check, so response time doesn't reveal which emails exist.
    await passwordMatches(password, await decoyHash())
    return { ok: false, reason: "wrong" }
  }
  if (staff.passwordLockedUntil && now < staff.passwordLockedUntil) {
    return { ok: false, reason: "locked", retryInMinutes: minutesUntil(staff.passwordLockedUntil, now) }
  }

  if (!(await passwordMatches(password, staff.passwordHash))) {
    const fails = staff.failedPasswords + 1
    if (fails >= MAX_FAILS) {
      updateStaff(staff.id, { failedPasswords: 0, passwordLockedUntil: now + LOCK_MS })
      recordAudit({ actor: actor(staff), action: "staff.locked", summary: "Locked after too many wrong passwords" })
      return { ok: false, reason: "locked", retryInMinutes: LOCK_MS / 60_000 }
    }
    updateStaff(staff.id, { failedPasswords: fails })
    return { ok: false, reason: "wrong" }
  }

  updateStaff(staff.id, { failedPasswords: 0, passwordLockedUntil: null })
  await savePendingSignIn({ id: staff.id, nonce: randomUUID(), expiresAt: now + SIGN_IN_MINUTES * 60_000 })
  return { ok: true }
}

/** The sign-in waiting for its second step, if it hasn't expired. */
export async function getPendingSignIn(now: number) {
  const pending = await readPendingSignIn()
  if (!pending || now > pending.expiresAt) return null
  const staff = await findStaff(pending.id)
  if (!staff || !staff.active) return null
  return { pending, staff }
}

export type SetupDetails = { uri: string; secret: string; email: string }

/** The authenticator secret to scan, kept the same until it's confirmed. */
export function startTotpSetup(staff: Staff): SetupDetails {
  const secret = staff.pendingTotpSecret ?? newTotpSecret()
  if (!staff.pendingTotpSecret) updateStaff(staff.id, { pendingTotpSecret: secret })
  return { uri: totpUri({ issuer: ISSUER, account: staff.email, secret }), secret: formatSecret(secret), email: staff.email }
}

type Locked = { ok: false; reason: "locked"; retryInMinutes: number }
type CodeFailure = { ok: false; reason: "expired" } | { ok: false; reason: "wrong"; attemptsLeft: number } | Locked

/** Counts a wrong code; locks the account's second step after MAX_FAILS. */
function codeFailed(staff: Staff, now: number): CodeFailure {
  const fails = staff.failedCodes + 1
  if (fails >= MAX_FAILS) {
    updateStaff(staff.id, { failedCodes: 0, codeLockedUntil: now + LOCK_MS })
    recordAudit({ actor: actor(staff), action: "staff.locked", summary: "Locked after too many wrong codes" })
    return { ok: false, reason: "locked", retryInMinutes: LOCK_MS / 60_000 }
  }
  updateStaff(staff.id, { failedCodes: fails })
  return { ok: false, reason: "wrong", attemptsLeft: MAX_FAILS - fails }
}

function lockedNow(staff: Staff, now: number): Locked | null {
  return staff.codeLockedUntil && now < staff.codeLockedUntil
    ? { ok: false, reason: "locked", retryInMinutes: minutesUntil(staff.codeLockedUntil, now) }
    : null
}

/** Starts the session for a finished sign-in. */
async function completeSignIn(staff: Staff, now: number): Promise<Staff> {
  await clearPendingSignIn()
  const signedIn = updateStaff(staff.id, { lastLoginAt: now, failedCodes: 0, codeLockedUntil: null, setupNonce: null }) ?? staff
  await startStaffSession(signedIn)
  recordAudit({ actor: actor(staff), action: "staff.sign_in", summary: "Signed in" })
  return signedIn
}

export type SetupResult = { ok: true; backupCodes: string[] } | CodeFailure

/**
 * Confirms the first authenticator code and issues backup codes. Doesn't
 * sign in yet: the codes are shown first, then finishSetup() signs in.
 */
export async function confirmTotpSetup(code: string): Promise<SetupResult> {
  const now = Date.now()
  const current = await getPendingSignIn(now)
  if (!current) return { ok: false, reason: "expired" }
  const { pending, staff } = current

  const locked = lockedNow(staff, now)
  if (locked) return locked
  if (staff.totpSecret || !staff.pendingTotpSecret) return { ok: false, reason: "expired" }

  const step = matchTotp(staff.pendingTotpSecret, code, now, null)
  if (step === null) return codeFailed(staff, now)

  const { codes, hashes } = newBackupCodes(staff.id)
  updateStaff(staff.id, {
    totpSecret: staff.pendingTotpSecret,
    pendingTotpSecret: null,
    lastTotpStep: step,
    backupCodeHashes: hashes,
    setupNonce: pending.nonce,
    failedCodes: 0,
  })
  recordAudit({ actor: actor(staff), action: "staff.2fa_setup", summary: "Set up two-step verification" })
  return { ok: true, backupCodes: codes }
}

/** After the backup codes were shown: signs in the sign-in that set up the authenticator. */
export async function finishSetup(): Promise<Staff | null> {
  const now = Date.now()
  const current = await getPendingSignIn(now)
  if (!current || !current.staff.setupNonce || current.staff.setupNonce !== current.pending.nonce) return null
  return completeSignIn(current.staff, now)
}

export type SecondStepResult = { ok: true; staff: Staff; backupCodesLeft: number | null } | CodeFailure

/** Checks an authenticator code or a backup code, then signs in. */
export async function verifySecondStep(kind: "app" | "backup", code: string): Promise<SecondStepResult> {
  const now = Date.now()
  const current = await getPendingSignIn(now)
  if (!current) return { ok: false, reason: "expired" }
  const { staff } = current

  const locked = lockedNow(staff, now)
  if (locked) return locked
  if (!staff.totpSecret) return { ok: false, reason: "expired" }

  if (kind === "app") {
    const step = matchTotp(staff.totpSecret, code, now, staff.lastTotpStep)
    if (step === null) return codeFailed(staff, now)
    updateStaff(staff.id, { lastTotpStep: step })
    return { ok: true, staff: await completeSignIn(staff, now), backupCodesLeft: null }
  }

  const index = findBackupCode(staff.id, code, staff.backupCodeHashes)
  if (index < 0) return codeFailed(staff, now)
  const remaining = staff.backupCodeHashes.filter((_, i) => i !== index)
  updateStaff(staff.id, { backupCodeHashes: remaining })
  recordAudit({ actor: actor(staff), action: "staff.backup_code_used", summary: "Signed in with a backup code" })
  return { ok: true, staff: await completeSignIn(staff, now), backupCodesLeft: remaining.length }
}
