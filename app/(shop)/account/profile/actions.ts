"use server"

import { refresh } from "next/cache"
import { redirect } from "next/navigation"

import { requireBuyer } from "@/lib/auth/customer"
import { updateProfile } from "@/lib/auth/profiles"
import { endAllSessions } from "@/lib/auth/session"
import { clearDraft } from "@/lib/buy/draft"
import { normalisePhone, PHONE_ERROR } from "@/lib/phone"

const RETURN_TO = "/account/profile"

export type ContactState = { phoneError?: string; savedCount: number }

/** Phone number and the marketing email choice. */
export async function updateContact(prev: ContactState, formData: FormData): Promise<ContactState> {
  const { email } = await requireBuyer(RETURN_TO)
  const phone = normalisePhone(formData.get("phone"))
  if (phone === undefined) return { phoneError: PHONE_ERROR, savedCount: prev.savedCount }

  updateProfile(email, { phone, marketingOptIn: formData.get("marketing") === "on" })
  refresh()
  return { savedCount: prev.savedCount + 1 }
}

/** Records the request; an admin deletes the account and emails to confirm. */
export async function requestAccountDeletion() {
  const { email, profile } = await requireBuyer(RETURN_TO)
  if (!profile.deletionRequestedAt) updateProfile(email, { deletionRequestedAt: Date.now() })
  refresh()
}

/** Signs this customer out everywhere, including here. */
export async function logOutEverywhere() {
  const { email } = await requireBuyer(RETURN_TO)
  await Promise.all([endAllSessions(email), clearDraft()])
  redirect("/login")
}
