import "server-only"

import { backend, isOutage, toMs, type BackendError } from "@/lib/backend"
import type { Session } from "@/lib/auth/session"
import { toCountry, type Country } from "@/lib/money"

/**
 * Customer profiles and saved usernames, owned by the backend.
 */

export const MAX_SAVED_USERNAMES = 10

export type SavedUsername = { id: string; username: string; label: string | null }

export type Profile = {
  email: string
  confirmedAdultAt: number
  acceptedTermsAt: number
  phone: string | null
  /** Picks the currency checkout starts on (NG: naira, GH: cedis). */
  country: Country
  marketingOptIn: boolean
  deletionRequestedAt: number | null
  /** Default first, then oldest first. */
  usernames: SavedUsername[]
  defaultUsernameId: string | null
}

type BackendProfile = {
  confirmedAdultAt: string
  acceptedTermsAt: string
  phone: string | null
  country?: string
  marketingOptIn: boolean
  deletionRequestedAt: string | null
}

type Me = { email: string; profile: BackendProfile | null }
type UsernameDto = SavedUsername & { isDefault: boolean; createdAt: string }

function unavailable(res: BackendError): never {
  throw new Error(`The account service didn't answer (${res.error}).`)
}

/** The customer's profile with their saved usernames, or null if first login (18+, terms) isn't done yet. */
export async function getProfile(session: Session): Promise<Profile | null> {
  const [me, names] = await Promise.all([
    backend<Me>("/me", { token: session.token }),
    backend<{ usernames: UsernameDto[] }>("/me/usernames", { token: session.token }),
  ])
  if (!me.ok) unavailable(me)
  if (!me.data.profile) return null
  if (!names.ok) unavailable(names)
  const p = me.data.profile
  const usernames = names.data.usernames
  return {
    email: me.data.email,
    confirmedAdultAt: toMs(p.confirmedAdultAt)!,
    acceptedTermsAt: toMs(p.acceptedTermsAt)!,
    phone: p.phone,
    country: toCountry(p.country),
    marketingOptIn: p.marketingOptIn,
    deletionRequestedAt: toMs(p.deletionRequestedAt),
    usernames: usernames.map(({ id, username, label }) => ({ id, username, label })),
    defaultUsernameId: usernames.find((u) => u.isDefault)?.id ?? null,
  }
}

export type ProfileFieldErrors = Partial<Record<"confirmedAdult" | "acceptedTerms" | "phone" | "firstUsername" | "country", string>>

export type CompleteResult =
  { ok: true } | { ok: false; reason: "already_complete" } | { ok: false; reason: "invalid"; fields: ProfileFieldErrors }

/** Finishes first login. The backend saves the first username as the default saved username. */
export async function completeProfile(
  session: Session,
  input: { phone: string | null; firstUsername: string | null; country: Country }
): Promise<CompleteResult> {
  const res = await backend<{ profile: BackendProfile }>("/me/profile", {
    method: "POST",
    token: session.token,
    body: { confirmedAdult: true, acceptedTerms: true, ...input },
  })
  if (res.ok) return { ok: true }
  if (res.error === "already_complete") return { ok: false, reason: "already_complete" }
  if (res.error === "validation_failed") return { ok: false, reason: "invalid", fields: (res.fields ?? {}) as ProfileFieldErrors }
  return unavailable(res)
}

/** Phone, country and the marketing email choice. `phone: null` clears it. */
export async function updateContact(
  session: Session,
  change: { phone: string | null; country: Country; marketingOptIn: boolean }
): Promise<"ok" | "invalid_phone" | "invalid_country"> {
  const res = await backend<Me>("/me", { method: "PATCH", token: session.token, body: change })
  if (res.ok) return "ok"
  if (res.error === "validation_failed")
    return (res.fields as Record<string, unknown> | undefined)?.country ? "invalid_country" : "invalid_phone"
  return unavailable(res)
}

/** Records the request; staff complete it. Repeat calls keep the first time. */
export async function requestDeletion(session: Session): Promise<void> {
  const res = await backend<{ deletionRequestedAt: string }>("/me/deletion-request", { method: "POST", token: session.token })
  if (!res.ok) unavailable(res)
}

/** The customer's data as the backend holds it, orders and saved usernames included (NDPA access request). */
export async function exportAccount(session: Session): Promise<unknown> {
  const res = await backend<unknown>("/me/export", { token: session.token })
  if (!res.ok) {
    if (isOutage(res)) unavailable(res)
    throw new Error(`Couldn't export the account (${res.error}).`)
  }
  return res.data
}

/** The default saved username first, then the rest. */
export function savedUsernames(profile: Pick<Profile, "usernames" | "defaultUsernameId">): SavedUsername[] {
  const first = profile.usernames.find((u) => u.id === profile.defaultUsernameId)
  return first ? [first, ...profile.usernames.filter((u) => u !== first)] : profile.usernames
}

export type AddUsernameResult =
  | { ok: true }
  | { ok: false; reason: "duplicate" | "limit_reached" | "unavailable" }
  | { ok: false; reason: "invalid"; fields: { username?: string; label?: string } }

/** Saves a username (the first one becomes the default). */
export async function addUsername(session: Session, username: string, label: string | null): Promise<AddUsernameResult> {
  const res = await backend<UsernameDto>("/me/usernames", {
    method: "POST",
    token: session.token,
    body: { username, ...(label ? { label } : {}) },
  })
  if (res.ok) return { ok: true }
  if (res.error === "duplicate" || res.error === "limit_reached") return { ok: false, reason: res.error }
  if (res.error === "validation_failed")
    return { ok: false, reason: "invalid", fields: (res.fields ?? {}) as { username?: string; label?: string } }
  return { ok: false, reason: "unavailable" }
}

export type UsernameChange = "ok" | "not_found" | "unavailable"

/** Deletes a saved username; if it was the default, the oldest remaining one becomes the default. */
export async function removeUsername(session: Session, id: string): Promise<UsernameChange> {
  const res = await backend(`/me/usernames/${encodeURIComponent(id)}`, { method: "DELETE", token: session.token })
  return res.ok ? "ok" : res.error === "not_found" ? "not_found" : "unavailable"
}

export async function setDefaultUsername(session: Session, id: string): Promise<UsernameChange> {
  const res = await backend<UsernameDto>(`/me/usernames/${encodeURIComponent(id)}/default`, { method: "POST", token: session.token })
  return res.ok ? "ok" : res.error === "not_found" ? "not_found" : "unavailable"
}
