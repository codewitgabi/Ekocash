import "server-only"

import { randomUUID } from "node:crypto"

/**
 * Customer profiles: 18+ confirmation, terms, phone, saved usernames and
 * preferences. Kept in server memory until the backend's profile endpoints
 * exist, so they reset when the server restarts.
 */

export const MAX_SAVED_USERNAMES = 10

export type SavedUsername = { id: string; username: string; label: string | null }

export type Profile = {
  email: string
  confirmedAdultAt: number
  acceptedTermsAt: number
  phone: string | null
  usernames: SavedUsername[]
  defaultUsernameId: string | null
  marketingOptIn: boolean
  deletionRequestedAt: number | null
  /** Bumped by "Log out of all devices"; older sessions stop working. */
  sessionVersion: number
}

type NewProfile = Pick<Profile, "email" | "confirmedAdultAt" | "acceptedTermsAt" | "phone">

const store: Map<string, Profile> = ((globalThis as { __ekProfiles?: Map<string, Profile> }).__ekProfiles ??= new Map())

export function getProfile(email: string): Profile | null {
  return store.get(email) ?? null
}

export function hasCompletedWelcome(email: string): boolean {
  return store.has(email)
}

export function createProfile(input: NewProfile, firstUsername: string | null): Profile {
  const profile: Profile = {
    ...input,
    usernames: [],
    defaultUsernameId: null,
    marketingOptIn: false,
    deletionRequestedAt: null,
    sessionVersion: store.get(input.email)?.sessionVersion ?? 0,
  }
  store.set(profile.email, profile)
  return firstUsername ? addUsername(profile.email, firstUsername, null) ?? profile : profile
}

export function updateProfile(email: string, change: Partial<Omit<Profile, "email">>): Profile | null {
  const profile = store.get(email)
  if (!profile) return null
  const next = { ...profile, ...change }
  store.set(email, next)
  return next
}

/** The default saved username first, then the rest in the order they were added. */
export function savedUsernames(profile: Profile): SavedUsername[] {
  const first = profile.usernames.find((u) => u.id === profile.defaultUsernameId)
  return first ? [first, ...profile.usernames.filter((u) => u !== first)] : profile.usernames
}

/** Adds a username (the first one becomes the default). Repeats are ignored. */
export function addUsername(email: string, username: string, label: string | null): Profile | null {
  const profile = store.get(email)
  if (!profile) return null
  if (profile.usernames.some((u) => u.username === username)) return profile
  const entry = { id: randomUUID(), username, label }
  return updateProfile(email, {
    usernames: [...profile.usernames, entry],
    defaultUsernameId: profile.defaultUsernameId ?? entry.id,
  })
}

export function removeUsername(email: string, id: string): Profile | null {
  const profile = store.get(email)
  if (!profile) return null
  const usernames = profile.usernames.filter((u) => u.id !== id)
  const defaultUsernameId = profile.defaultUsernameId === id ? (usernames[0]?.id ?? null) : profile.defaultUsernameId
  return updateProfile(email, { usernames, defaultUsernameId })
}

export function setDefaultUsername(email: string, id: string): Profile | null {
  const profile = store.get(email)
  if (!profile?.usernames.some((u) => u.id === id)) return profile ?? null
  return updateProfile(email, { defaultUsernameId: id })
}
