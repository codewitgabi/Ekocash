import "server-only"

/**
 * Customer profiles (18+ confirmation, terms, phone, saved username).
 * Kept in server memory until the backend's profile endpoints exist, so
 * they reset when the server restarts.
 */

export type Profile = {
  email: string
  confirmedAdultAt: number
  acceptedTermsAt: number
  phone: string | null
  savedUsername: string | null
}

const store = ((globalThis as { __ekProfiles?: Map<string, Profile> }).__ekProfiles ??= new Map())

export function getProfile(email: string): Profile | null {
  return store.get(email) ?? null
}

export function hasCompletedWelcome(email: string): boolean {
  return store.has(email)
}

export function saveProfile(profile: Profile) {
  store.set(profile.email, profile)
}
