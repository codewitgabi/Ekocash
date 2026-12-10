"use server"

import { redirect } from "next/navigation"

import { requireBuyer } from "@/lib/auth/customer"
import { saveDraft } from "@/lib/buy/draft"
import { requireOrderingOpen } from "@/lib/buy/ordering"
import { checkOrderLimits } from "@/lib/buy/limits"
import { getPackage } from "@/lib/packages"
import { normalisePhone, PHONE_ERROR } from "@/lib/phone"
import { normaliseUsername, usernameError } from "@/lib/username"

export type DetailsField = "username" | "usernameRepeat" | "phone"

export type DetailsState = {
  errors: Partial<Record<DetailsField, string>>
  formError?: string
}

/** Checks the username step and carries it to the confirm step. */
export async function saveOrderDetails(packageId: string, _prev: DetailsState, formData: FormData): Promise<DetailsState> {
  const pkg = await getPackage(packageId)
  if (!pkg) redirect("/packages")
  const { email, session } = await requireBuyer(`/buy/${pkg.id}`)
  await requireOrderingOpen()
  if (!pkg.available) redirect(`/packages?unavailable=${pkg.id}`)

  const username = normaliseUsername(formData.get("username"))
  const repeat = normaliseUsername(formData.get("usernameRepeat"))
  const phone = normalisePhone(formData.get("phone"))
  const errors: DetailsState["errors"] = {}

  const badUsername = usernameError(username)
  if (badUsername) errors.username = badUsername
  else if (repeat !== username) errors.usernameRepeat = "The two usernames don't match. Check both boxes, including capital letters."
  if (phone === undefined) errors.phone = PHONE_ERROR
  if (Object.keys(errors).length) return { errors }

  const limit = await checkOrderLimits(session, pkg.id)
  if (limit.status === "over") return { errors: {}, formError: limit.message }

  // A fresh key per draft: retrying "Continue to payment" can't create a second order.
  await saveDraft({ email, packageId: pkg.id, username, phone: phone ?? null, idempotencyKey: crypto.randomUUID() })
  redirect(`/buy/${pkg.id}/confirm`)
}
