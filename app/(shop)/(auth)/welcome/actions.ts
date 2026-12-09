"use server"

import { redirect } from "next/navigation"

import { safeNextPath } from "@/lib/auth/next-path"
import { saveProfile } from "@/lib/auth/profiles"
import { getSession } from "@/lib/auth/session"

export type WelcomeField = "adult" | "terms" | "phone" | "username"

export type WelcomeState = {
  errors: Partial<Record<WelcomeField, string>>
}

/** Nigerian mobile number, local (0803…) or international (+234803…). */
const NG_MOBILE = /^(?:\+?234|0)([789]\d{9})$/

/** Saves the first-login details, then sends them on their way. */
export async function completeWelcome(_prev: WelcomeState, formData: FormData): Promise<WelcomeState> {
  const session = await getSession()
  if (!session) redirect("/login?next=/welcome")

  const phoneRaw = String(formData.get("phone") ?? "").replace(/[\s()-]/g, "")
  const username = String(formData.get("username") ?? "").trim()
  const phoneMatch = phoneRaw.match(NG_MOBILE)
  const errors: WelcomeState["errors"] = {}

  if (formData.get("adult") !== "on") errors.adult = "You need to be 18 or older to buy game cash."
  if (formData.get("terms") !== "on") errors.terms = "Accept the Terms and Privacy Policy to continue."
  if (phoneRaw && !phoneMatch) errors.phone = "Enter a Nigerian mobile number, like 0803 123 4567, or leave it empty."
  if (username.length > 32) errors.username = "Usernames can be up to 32 characters."
  if (Object.keys(errors).length) return { errors }

  const now = Date.now()
  saveProfile({
    email: session.email,
    confirmedAdultAt: now,
    acceptedTermsAt: now,
    phone: phoneMatch ? `+234${phoneMatch[1]}` : null,
    savedUsername: username || null,
  })

  redirect(safeNextPath(formData.get("next")) ?? "/packages")
}
