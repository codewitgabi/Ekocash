import "server-only"

import { redirect } from "next/navigation"

import type { StaffRole } from "@/lib/admin/roles"
import { staffToken } from "@/lib/admin/session"
import type { StaffListItem } from "@/lib/admin/staff"
import { backend, EMAIL_TIMEOUT_MS, isOutage, toMs, type BackendError } from "@/lib/backend"

/**
 * Staff management against the backend. Admins only; the backend checks the
 * role itself and writes the audit entries. Any change to someone's access ends their sessions at once.
 */

export const INVITE_HOURS = 72
export const PASSWORD_MIN = 12
export const PASSWORD_MAX = 128

type StaffItemDto = Omit<StaffListItem, "lastLoginAt" | "createdAt"> & { lastLoginAt: string | null; createdAt: string }
type InviteDto = { id: string; name: string; email: string; role: StaffRole; invitedBy: string; createdAt: string; expiresAt: string }

export type Invite = { id: string; name: string; email: string; role: StaffRole; invitedBy: string; createdAt: number; expiresAt: number }

const toItem = (s: StaffItemDto): StaffListItem => ({ ...s, lastLoginAt: toMs(s.lastLoginAt), createdAt: toMs(s.createdAt)! })
const toInvite = (i: InviteDto): Invite => ({ ...i, createdAt: toMs(i.createdAt)!, expiresAt: toMs(i.expiresAt)! })

/** Calls a staff endpoint with the signed-in admin's token. Redirects to sign-in when signed out or on a 401. */
async function asAdmin<T>(
  path: string,
  options: { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown; timeoutMs?: number } = {}
) {
  const token = await staffToken()
  if (!token) redirect("/admin/login")
  const res = await backend<T>(path, { ...options, token })
  if (!res.ok && res.status === 401) redirect("/admin/login")
  return res
}

function unavailable(res: BackendError): never {
  throw new Error(`The staff service didn't answer (${res.error}).`)
}

/** Everyone who can sign in, by name. */
export async function listStaff(): Promise<StaffListItem[]> {
  const res = await asAdmin<{ staff: StaffItemDto[] }>("/staff")
  if (!res.ok) unavailable(res)
  return res.data.staff.map(toItem)
}

/** Invites not yet used, cancelled or expired, newest first. */
export async function openInvites(): Promise<Invite[]> {
  const res = await asAdmin<{ invites: InviteDto[] }>("/staff/invites")
  if (!res.ok) unavailable(res)
  return res.data.invites.map(toInvite)
}

export type StaffChange =
  { ok: true } | { ok: false; reason: "not_found" | "cannot_change_self" | "last_admin" | "unchanged" | "forbidden" }

function changeResult(res: Awaited<ReturnType<typeof asAdmin>>): StaffChange {
  if (res.ok) return { ok: true }
  if (["not_found", "cannot_change_self", "last_admin", "unchanged", "forbidden"].includes(res.error)) {
    return { ok: false, reason: res.error as Exclude<StaffChange, { ok: true }>["reason"] }
  }
  return unavailable(res)
}

const staffPath = (id: string, rest = "") => `/staff/${encodeURIComponent(id)}${rest}`

/** Changes the role. The person's sessions end so the console reloads with the right pages. */
export async function changeRole(id: string, role: StaffRole): Promise<StaffChange> {
  return changeResult(await asAdmin(staffPath(id), { method: "PATCH", body: { role } }))
}

/** Disabling signs the person out at once and blocks sign-in; enabling allows it again. */
export async function setActive(id: string, active: boolean): Promise<StaffChange> {
  return changeResult(await asAdmin(staffPath(id, active ? "/enable" : "/disable"), { method: "POST" }))
}

/** Clears the authenticator and backup codes; setup runs again at their next sign-in. */
export async function resetTwoFactor(id: string): Promise<StaffChange> {
  return changeResult(await asAdmin(staffPath(id, "/reset-2fa"), { method: "POST" }))
}

export type InviteResult =
  | { ok: true; link: string; emailSent: boolean; invite: Invite }
  | { ok: false; reason: "already_staff" | "not_found" }
  | { ok: false; reason: "invalid"; fields: Record<string, string> }

function inviteResult(res: Awaited<ReturnType<typeof asAdmin<{ invite: InviteDto; link: string; emailSent: boolean }>>>): InviteResult {
  if (res.ok) return { ok: true, link: res.data.link, emailSent: res.data.emailSent, invite: toInvite(res.data.invite) }
  if (res.error === "already_staff" || res.error === "not_found") return { ok: false, reason: res.error }
  if (res.error === "validation_failed") return { ok: false, reason: "invalid", fields: (res.fields ?? {}) as Record<string, string> }
  return unavailable(res)
}

/** Invites someone; the backend emails the link and returns it once, so an admin can copy it too. */
export async function inviteStaff(input: { name: string; email: string; role: StaffRole }): Promise<InviteResult> {
  return inviteResult(await asAdmin("/staff/invites", { method: "POST", body: input, timeoutMs: EMAIL_TIMEOUT_MS }))
}

/** A fresh link for the same invite. The old link stops working. */
export async function renewInvite(inviteId: string): Promise<InviteResult> {
  return inviteResult(
    await asAdmin(`/staff/invites/${encodeURIComponent(inviteId)}/renew`, { method: "POST", timeoutMs: EMAIL_TIMEOUT_MS })
  )
}

export async function revokeInvite(inviteId: string): Promise<boolean> {
  const res = await asAdmin(`/staff/invites/${encodeURIComponent(inviteId)}`, { method: "DELETE" })
  if (res.ok) return true
  if (res.error === "not_found") return false
  return unavailable(res)
}

// Invite links: the invitee isn't signed in, so these calls carry no token.

export type InviteLookup = { invite: { name: string; email: string; role: StaffRole } } | { reason: "invalid" | "used" | "expired" }

/** The open invite behind a link, or why it can't be used. */
export async function findInvite(token: string): Promise<InviteLookup> {
  const res = await backend<{ name: string; email: string; role: StaffRole }>(`/staff/invites/${encodeURIComponent(token)}`)
  if (res.ok) return { invite: res.data }
  if (res.error === "used") return { reason: "used" }
  if (res.error === "expired") return { reason: "expired" }
  if (isOutage(res)) unavailable(res)
  return { reason: "invalid" }
}

const WEAK_REASONS: Record<string, string> = {
  too_short: `Use at least ${PASSWORD_MIN} characters.`,
  too_long: `Use at most ${PASSWORD_MAX} characters.`,
  contains_email: "Don't include your email address in it.",
  too_common: "That's too easy to guess. Try a few unrelated words.",
  breached: "That password has appeared in a data breach elsewhere. Choose a different one.",
}

export type AcceptResult = { ok: true } | { ok: false; reason: "invalid" | "used" | "expired" | "already_staff" | "weak"; problem?: string }

/** Creates the account from the invite. They then sign in and set up two-step verification. */
export async function acceptInvite(token: string, password: string): Promise<AcceptResult> {
  const res = await backend<{ email: string }>(`/staff/invites/${encodeURIComponent(token)}/accept`, { method: "POST", body: { password } })
  if (res.ok) return { ok: true }
  switch (res.error) {
    case "weak_password":
      return { ok: false, reason: "weak", problem: WEAK_REASONS[String(res.reason)] ?? "Choose a stronger password." }
    case "used":
    case "expired":
    case "already_staff":
      return { ok: false, reason: res.error }
    case "not_found":
      return { ok: false, reason: "invalid" }
    default:
      return unavailable(res)
  }
}
