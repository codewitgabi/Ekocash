"use server"

import { refresh } from "next/cache"
import { redirect } from "next/navigation"

import { requireBuyer } from "@/lib/auth/customer"
import { requestDeletion, updateContact as saveContact } from "@/lib/auth/profiles"
import { endAllSessions } from "@/lib/auth/session"
import { clearDraft } from "@/lib/buy/draft"
import { toCountry } from "@/lib/money"
import { normalisePhone, PHONE_ERROR } from "@/lib/phone"

const RETURN_TO = "/account/profile"

export type ContactState = { phoneError?: string; countryError?: string; savedCount: number }

/** Phone number, country and the marketing email choice. */
export async function updateContact(prev: ContactState, formData: FormData): Promise<ContactState> {
  const { session } = await requireBuyer(RETURN_TO)
  const phone = normalisePhone(formData.get("phone"))
  if (phone === undefined) return { phoneError: PHONE_ERROR, savedCount: prev.savedCount }

  const result = await saveContact(session, {
    phone,
    country: toCountry(formData.get("country")),
    marketingOptIn: formData.get("marketing") === "on",
  })
  if (result === "invalid_phone") return { phoneError: PHONE_ERROR, savedCount: prev.savedCount }
  if (result === "invalid_country") return { countryError: "Choose Nigeria or Ghana.", savedCount: prev.savedCount }
  refresh()
  return { savedCount: prev.savedCount + 1 }
}

/** Records the request; an admin deletes the account and emails to confirm. */
export async function requestAccountDeletion() {
  const { session, profile } = await requireBuyer(RETURN_TO)
  if (!profile.deletionRequestedAt) await requestDeletion(session)
  refresh()
}

/** Signs this customer out everywhere, including here. */
export async function logOutEverywhere() {
  await requireBuyer(RETURN_TO)
  await Promise.all([endAllSessions(), clearDraft()])
  redirect("/login")
}
