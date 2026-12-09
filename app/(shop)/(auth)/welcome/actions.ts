"use server"

import { redirect } from "next/navigation"

import { safeNextPath } from "@/lib/auth/next-path"
import { saveProfile } from "@/lib/auth/profiles"
import { getSession } from "@/lib/auth/session"
import { normalisePhone, PHONE_ERROR } from "@/lib/phone"
import { normaliseUsername, usernameError } from "@/lib/username"

export type WelcomeField = "adult" | "terms" | "phone" | "username"

export type WelcomeState = {
  errors: Partial<Record<WelcomeField, string>>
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

  const now = Date.now()
  saveProfile({
    email: session.email,
    confirmedAdultAt: now,
    acceptedTermsAt: now,
    phone: phone ?? null,
    savedUsername: username || null,
  })

  redirect(safeNextPath(formData.get("next")) ?? "/packages")
}
