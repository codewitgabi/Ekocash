import "server-only"

import { randomBytes, randomUUID } from "node:crypto"

import { recordAudit } from "@/lib/admin/audit"
import { ROLE_LABELS, type StaffRole } from "@/lib/admin/roles"
import { allStaff, createStaff, findStaff, findStaffByEmail, updateStaff, type Staff } from "@/lib/admin/staff"
import { sign } from "@/lib/signed-cookie"

/**
 * Staff management: invites, roles, access and two-step resets. Stand-in
 * until the backend's staff API exists (see the sign-in handoff). Any change
 * to someone's access ends their sessions at once.
 */

export const INVITE_HOURS = 72
export const PASSWORD_MIN = 12
export const PASSWORD_MAX = 128

export type Invite = {
  id: string
  /** HMAC of the link token; the token itself is only ever shown once. */
  tokenHash: string
  name: string
  email: string
  role: StaffRole
  invitedBy: string
  createdAt: number
  expiresAt: number
  acceptedAt: number | null
  revokedAt: number | null
}

const invites = ((globalThis as { __ekInvites?: Invite[] }).__ekInvites ??= [])

const actorOf = (staff: Staff) => ({ id: staff.id, name: staff.name })
const hashToken = (token: string) => sign(`staff-invite:${token}`)

/** Invites not yet used, revoked or expired, newest first. */
export function openInvites(now: number): Invite[] {
  return invites.filter((i) => !i.acceptedAt && !i.revokedAt && i.expiresAt > now).reverse()
}

export type StaffChange =
  | { ok: true }
  | { ok: false; reason: "not_found" | "cannot_change_self" | "last_admin" | "unchanged" }

/** Active admins other than `except`, so we never leave the console without one. */
async function otherActiveAdmins(except: string): Promise<number> {
  return (await allStaff()).filter((s) => s.id !== except && s.active && s.role === "admin").length
}

/** Loads the target and applies the guards every change shares. */
async function guarded(actor: Staff, id: string, losesAdmin: boolean): Promise<{ target: Staff } | { error: StaffChange }> {
  const target = await findStaff(id)
  if (!target) return { error: { ok: false, reason: "not_found" } }
  if (target.id === actor.id) return { error: { ok: false, reason: "cannot_change_self" } }
  if (losesAdmin && target.role === "admin" && target.active && (await otherActiveAdmins(target.id)) === 0) {
    return { error: { ok: false, reason: "last_admin" } }
  }
  return { target }
}

/** New role; their sessions end so the console reloads with the right pages. */
export async function changeRole(actor: Staff, id: string, role: StaffRole): Promise<StaffChange> {
  const found = await guarded(actor, id, role !== "admin")
  if ("error" in found) return found.error
  const { target } = found
  if (target.role === role) return { ok: false, reason: "unchanged" }
  updateStaff(id, { role, sessionVersion: target.sessionVersion + 1 })
  recordAudit({
    actor: actorOf(actor),
    action: "staff.role_changed",
    summary: `Changed ${target.name} from ${ROLE_LABELS[target.role]} to ${ROLE_LABELS[role]}`,
    detail: { staffId: id, email: target.email, from: target.role, to: role },
  })
  return { ok: true }
}

/** Off: signed out now and can't sign in. On: can sign in again. */
export async function setActive(actor: Staff, id: string, active: boolean): Promise<StaffChange> {
  const found = await guarded(actor, id, !active)
  if ("error" in found) return found.error
  const { target } = found
  if (target.active === active) return { ok: false, reason: "unchanged" }
  updateStaff(id, active ? { active, failedPasswords: 0, passwordLockedUntil: null } : { active, sessionVersion: target.sessionVersion + 1 })
  recordAudit({
    actor: actorOf(actor),
    action: active ? "staff.enabled" : "staff.disabled",
    summary: `${active ? "Turned on" : "Turned off"} ${target.name}'s access`,
    detail: { staffId: id, email: target.email },
  })
  return { ok: true }
}

/** Clears the authenticator and backup codes; setup runs again at their next sign-in. */
export async function resetTwoFactor(actor: Staff, id: string): Promise<StaffChange> {
  const found = await guarded(actor, id, false)
  if ("error" in found) return found.error
  const { target } = found
  updateStaff(id, {
    totpSecret: null,
    pendingTotpSecret: null,
    lastTotpStep: null,
    backupCodeHashes: [],
    setupNonce: null,
    failedCodes: 0,
    codeLockedUntil: null,
    sessionVersion: target.sessionVersion + 1,
  })
  recordAudit({
    actor: actorOf(actor),
    action: "staff.2fa_reset",
    summary: `Reset ${target.name}'s two-step verification`,
    detail: { staffId: id, email: target.email },
  })
  return { ok: true }
}

export type InviteResult = { ok: true; token: string; invite: Invite } | { ok: false; reason: "already_staff" }

/**
 * Invites someone by email. Returns the link token once; only its hash is
 * kept. An earlier open invite to the same email is replaced.
 */
export async function inviteStaff(actor: Staff, input: { name: string; email: string; role: StaffRole }): Promise<InviteResult> {
  if (await findStaffByEmail(input.email)) return { ok: false, reason: "already_staff" }
  const now = Date.now()
  for (const old of invites) if (old.email === input.email && !old.acceptedAt && !old.revokedAt) old.revokedAt = now

  const token = randomBytes(32).toString("base64url")
  const invite: Invite = {
    id: randomUUID(),
    tokenHash: hashToken(token),
    ...input,
    invitedBy: actor.name,
    createdAt: now,
    expiresAt: now + INVITE_HOURS * 60 * 60_000,
    acceptedAt: null,
    revokedAt: null,
  }
  invites.push(invite)
  recordAudit({
    actor: actorOf(actor),
    action: "staff.invited",
    summary: `Invited ${input.name} as ${ROLE_LABELS[input.role]}`,
    detail: { email: input.email, role: input.role, expiresAt: new Date(invite.expiresAt).toISOString() },
  })
  return { ok: true, token, invite }
}

/** A fresh link for the same invite, valid for another INVITE_HOURS. The old link stops working. */
export function renewInvite(actor: Staff, inviteId: string): InviteResult | { ok: false; reason: "not_found" } {
  const invite = invites.find((i) => i.id === inviteId && !i.acceptedAt && !i.revokedAt)
  if (!invite) return { ok: false, reason: "not_found" }
  const token = randomBytes(32).toString("base64url")
  invite.tokenHash = hashToken(token)
  invite.expiresAt = Date.now() + INVITE_HOURS * 60 * 60_000
  recordAudit({
    actor: actorOf(actor),
    action: "staff.invite_renewed",
    summary: `Made a new invite link for ${invite.name}`,
    detail: { email: invite.email, expiresAt: new Date(invite.expiresAt).toISOString() },
  })
  return { ok: true, token, invite }
}

export function revokeInvite(actor: Staff, inviteId: string): boolean {
  const invite = invites.find((i) => i.id === inviteId && !i.acceptedAt && !i.revokedAt)
  if (!invite) return false
  invite.revokedAt = Date.now()
  recordAudit({ actor: actorOf(actor), action: "staff.invite_revoked", summary: `Cancelled ${invite.name}'s invite`, detail: { email: invite.email } })
  return true
}

/** The open invite behind a link, or why it can't be used. */
export function findInvite(token: string, now: number): { invite: Invite } | { reason: "invalid" | "used" | "expired" } {
  const hash = hashToken(token)
  const invite = invites.find((i) => i.tokenHash === hash)
  if (!invite || invite.revokedAt) return { reason: "invalid" }
  if (invite.acceptedAt) return { reason: "used" }
  if (invite.expiresAt <= now) return { reason: "expired" }
  return { invite }
}

/** A short reason the password won't do, or null. */
export function passwordProblem(password: string, email: string): string | null {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`
  if (password.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`
  const lower = password.toLowerCase()
  const name = email.split("@")[0].toLowerCase()
  if (name.length >= 4 && lower.includes(name)) return "Don't include your email address in it."
  if (/^(.)\1+$/.test(password) || /^(?:0123456789|1234567890|password|qwerty)/.test(lower)) return "That's too easy to guess. Try a few unrelated words."
  return null
}

export type AcceptResult = { ok: true } | { ok: false; reason: "invalid" | "used" | "expired" | "already_staff" | "weak"; problem?: string }

/** Creates the account from the invite. They then sign in and set up two-step verification. */
export async function acceptInvite(token: string, password: string): Promise<AcceptResult> {
  const found = findInvite(token, Date.now())
  if ("reason" in found) return { ok: false, reason: found.reason }
  const { invite } = found
  const problem = passwordProblem(password, invite.email)
  if (problem) return { ok: false, reason: "weak", problem }
  if (await findStaffByEmail(invite.email)) return { ok: false, reason: "already_staff" }

  invite.acceptedAt = Date.now()
  const staff = await createStaff({ name: invite.name, email: invite.email, role: invite.role, password })
  recordAudit({ actor: actorOf(staff), action: "staff.invite_accepted", summary: "Accepted the invite and set a password" })
  return { ok: true }
}
