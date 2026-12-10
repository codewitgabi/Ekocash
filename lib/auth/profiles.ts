import "server-only"

import { randomUUID } from "node:crypto"

import { backend, isOutage, toMs, type BackendError } from "@/lib/backend"
import type { Session } from "@/lib/auth/session"

/**
 * Customer profiles. The backend owns the account details (see auth.md,
 * "First login and profile"); saved usernames stay in server memory here
 * until the backend has endpoints to list and edit them, so they reset when
 * the server restarts.
 */

export const MAX_SAVED_USERNAMES = 10

export type SavedUsername = { id: string; username: string; label: string | null }

export type Profile = {
  email: string
  confirmedAdultAt: number
  acceptedTermsAt: number
  phone: string | null
  marketingOptIn: boolean
  deletionRequestedAt: number | null
  usernames: SavedUsername[]
  defaultUsernameId: string | null
}

type BackendProfile = {
  confirmedAdultAt: string
  acceptedTermsAt: string
  phone: string | null
  marketingOptIn: boolean
  deletionRequestedAt: string | null
}

type Me = { email: string; profile: BackendProfile | null }

type Usernames = { usernames: SavedUsername[]; defaultUsernameId: string | null }
const usernameStore: Map<string, Usernames> = ((globalThis as { __ekUsernames?: Map<string, Usernames> }).__ekUsernames ??= new Map())
const usernamesOf = (email: string): Usernames => usernameStore.get(email) ?? { usernames: [], defaultUsernameId: null }

function toProfile(email: string, p: BackendProfile): Profile {
  return {
    email,
    confirmedAdultAt: toMs(p.confirmedAdultAt)!,
    acceptedTermsAt: toMs(p.acceptedTermsAt)!,
    phone: p.phone,
    marketingOptIn: p.marketingOptIn,
    deletionRequestedAt: toMs(p.deletionRequestedAt),
    ...usernamesOf(email),
  }
}

function unavailable(res: BackendError): never {
  throw new Error(`The account service didn't answer (${res.error}).`)
}

/** The customer's profile, or null if first login (18+, terms) isn't done yet. */
export async function getProfile(session: Session): Promise<Profile | null> {
  const res = await backend<Me>("/me", { token: session.token })
  if (!res.ok) unavailable(res)
  return res.data.profile ? toProfile(res.data.email, res.data.profile) : null
}

export type ProfileFieldErrors = Partial<Record<"confirmedAdult" | "acceptedTerms" | "phone" | "firstUsername", string>>

export type CompleteResult = { ok: true } | { ok: false; reason: "already_complete" } | { ok: false; reason: "invalid"; fields: ProfileFieldErrors }

/** Finishes first login. The first username also becomes the customer's default saved username. */
export async function completeProfile(
  session: Session,
  input: { phone: string | null; firstUsername: string | null }
): Promise<CompleteResult> {
  const res = await backend<{ profile: BackendProfile }>("/me/profile", {
    method: "POST",
    token: session.token,
    body: { confirmedAdult: true, acceptedTerms: true, phone: input.phone, firstUsername: input.firstUsername },
  })
  if (res.ok || res.error === "already_complete") {
    if (input.firstUsername) addUsername(session.email, input.firstUsername, null)
    return res.ok ? { ok: true } : { ok: false, reason: "already_complete" }
  }
  if (res.error === "validation_failed") return { ok: false, reason: "invalid", fields: (res.fields ?? {}) as ProfileFieldErrors }
  return unavailable(res)
}

/** Phone and the marketing email choice. `phone: null` clears it. */
export async function updateContact(session: Session, change: { phone: string | null; marketingOptIn: boolean }): Promise<"ok" | "invalid_phone"> {
  const res = await backend<Me>("/me", { method: "PATCH", token: session.token, body: change })
  if (res.ok) return "ok"
  if (res.error === "validation_failed") return "invalid_phone"
  return unavailable(res)
}

/** Records the request; staff complete it. Repeat calls keep the first time. */
export async function requestDeletion(session: Session): Promise<void> {
  const res = await backend<{ deletionRequestedAt: string }>("/me/deletion-request", { method: "POST", token: session.token })
  if (!res.ok) unavailable(res)
}

export type AccountExport = {
  exportedAt: string
  email: string
  createdAt: string
  profile: BackendProfile | null
  acceptedTermsVersion: string | null
  savedUsernames: { username: string; label: string | null; isDefault: boolean; createdAt?: string }[]
  orders: unknown[]
}

/** The customer's data as the backend holds it (NDPA access request). */
export async function exportAccount(session: Session): Promise<AccountExport> {
  const res = await backend<AccountExport>("/me/export", { token: session.token })
  if (!res.ok) {
    if (isOutage(res)) unavailable(res)
    throw new Error(`Couldn't export the account (${res.error}).`)
  }
  return res.data
}

// ── Saved usernames (local until the backend has endpoints for them) ────

/** The default saved username first, then the rest in the order they were added. */
export function savedUsernames(profile: Pick<Profile, "usernames" | "defaultUsernameId">): SavedUsername[] {
  const first = profile.usernames.find((u) => u.id === profile.defaultUsernameId)
  return first ? [first, ...profile.usernames.filter((u) => u !== first)] : profile.usernames
}

/** Adds a username (the first one becomes the default). Repeats are ignored. */
export function addUsername(email: string, username: string, label: string | null) {
  const current = usernamesOf(email)
  if (current.usernames.some((u) => u.username === username)) return
  const entry = { id: randomUUID(), username, label }
  usernameStore.set(email, { usernames: [...current.usernames, entry], defaultUsernameId: current.defaultUsernameId ?? entry.id })
}

export function removeUsername(email: string, id: string) {
  const current = usernamesOf(email)
  const usernames = current.usernames.filter((u) => u.id !== id)
  const defaultUsernameId = current.defaultUsernameId === id ? (usernames[0]?.id ?? null) : current.defaultUsernameId
  usernameStore.set(email, { usernames, defaultUsernameId })
}

export function setDefaultUsername(email: string, id: string) {
  const current = usernamesOf(email)
  if (current.usernames.some((u) => u.id === id)) usernameStore.set(email, { ...current, defaultUsernameId: id })
}
