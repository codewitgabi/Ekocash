import "server-only"

import { redirect } from "next/navigation"

import { getProfile, type Profile } from "@/lib/auth/profiles"
import { getSession } from "@/lib/auth/session"

/**
 * For pages and actions only signed-in adults may use (the buy flow).
 * Sends everyone else to log in, or to the 18+ step, and back to `returnTo`.
 */
export async function requireBuyer(returnTo: string): Promise<{ email: string; profile: Profile }> {
  const session = await getSession()
  const next = encodeURIComponent(returnTo)
  if (!session) redirect(`/login?next=${next}`)

  const profile = getProfile(session.email)
  if (!profile) redirect(`/welcome?next=${next}`)

  return { email: session.email, profile }
}
