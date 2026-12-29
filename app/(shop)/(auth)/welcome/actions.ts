"use server"

import { redirect } from "next/navigation"

import { safeNextPath } from "@/lib/auth/next-path"
import { completeProfile } from "@/lib/auth/profiles"
import { getSession } from "@/lib/auth/session"
import { toCountry } from "@/lib/money"
import { normalisePhone, PHONE_ERROR } from "@/lib/phone"
import { normaliseUsername, usernameError } from "@/lib/username"

export type WelcomeField = "adult" | "terms" | "phone" | "username"

export type WelcomeState = {
  errors: Partial<Record<WelcomeField, string>>
  formError?: string
}

const USERNAME_REASONS: Record<string, string> = {
  too_short: "Usernames are at least 3 characters.",
  too_long: "Usernames are at most 32 characters.",
  invalid: "Use letters, numbers, dots, dashes and underscores only.",
}

/** Saves the first-login details, then sends them on their way. */
export async function completeWelcome(_prev: WelcomeState, formData: FormData): Promise<WelcomeState> {
  const session = await getSession()
  if (!session) redirect("/login?next=/welcome")

  const phone = normalisePhone(formData.get("phone"))
  const username = normaliseUsername(formData.get("username"))
  const errors: WelcomeState["errors"] = {}

  if (formData.get("adult") !== "on") errors.adult = "You need to be 18 or older to buy game cash."
  if (formData.get("terms") !== "on") errors.terms = "Accept the Terms and Privacy Policy to continue."
  if (phone === undefined) errors.phone = PHONE_ERROR
  const badUsername = username ? usernameError(username) : null
  if (badUsername) errors.username = badUsername
  if (Object.keys(errors).length) return { errors }

  const result = await completeProfile(session, {
    phone: phone ?? null,
    firstUsername: username || null,
    country: toCountry(formData.get("country")),
  })
  if (!result.ok && result.reason === "invalid") {
    // The backend validates again; map its field errors onto the form's own messages.
    const f = result.fields
    return {
      errors: {
        ...(f.confirmedAdult ? { adult: "You need to be 18 or older to buy game cash." } : {}),
        ...(f.acceptedTerms ? { terms: "Accept the Terms and Privacy Policy to continue." } : {}),
        ...(f.phone ? { phone: PHONE_ERROR } : {}),
        ...(f.firstUsername ? { username: USERNAME_REASONS[f.firstUsername] ?? USERNAME_REASONS.invalid } : {}),
      },
    }
  }

  // Completed here or already completed in another tab: either way, continue.
  redirect(safeNextPath(formData.get("next")) ?? "/packages")
}
