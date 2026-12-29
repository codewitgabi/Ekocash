"use server"

import { updateTag } from "next/cache"
import { redirect } from "next/navigation"

import { requireBuyer } from "@/lib/auth/customer"
import { clearDraft, getDraft } from "@/lib/buy/draft"
import { overLimitMessage } from "@/lib/buy/limits"
import { placeOrder as createOrder } from "@/lib/customer-orders"
import { getPackage, PACKAGES_TAG } from "@/lib/packages"
import { PHONE_ERROR } from "@/lib/phone"
import { SETTINGS_TAG } from "@/lib/settings"

export type ConfirmState = { error: string | null }

/** Creates the order at the server's price, in the currency picked, then opens checkout. */
export async function placeOrder(packageId: string, _prev: ConfirmState, formData: FormData): Promise<ConfirmState> {
  const pkg = await getPackage(packageId)
  if (!pkg) redirect("/packages")

  const { email, session } = await requireBuyer(`/buy/${pkg.id}`)

  const draft = await getDraft()
  if (!draft || draft.email !== email || draft.packageId !== pkg.id || !draft.idempotencyKey) redirect(`/buy/${pkg.id}`)

  if (formData.get("confirmed") !== "on") {
    return { error: "Tick the box to confirm the username is exactly right." }
  }

  const currency = formData.get("currency") === "GHS" ? "GHS" : "NGN"
  const result = await createOrder(
    session,
    { packageId: pkg.id, username: draft.username, phone: draft.phone, currency },
    draft.idempotencyKey
  )
  if (result.ok) {
    await clearDraft()
    redirect(`/checkout/${result.order.ref}`)
  }

  switch (result.reason) {
    case "profile_incomplete":
      redirect(`/welcome?next=${encodeURIComponent(`/buy/${pkg.id}`)}`)
    case "package_unavailable":
      redirect(`/packages?unavailable=${pkg.id}`)
    case "limit_exceeded":
      return { error: overLimitMessage(result.cap, result.currency, result.maxKobo, result.remainingKobo) }
    case "currency_unavailable":
      // Cedi orders were turned off since the page loaded: drop the cached rate so it shows naira only.
      updateTag(SETTINGS_TAG)
      updateTag(PACKAGES_TAG)
      return { error: "Paying in cedis isn't available right now. Check the price in naira and continue, or try again later." }
    case "invalid":
      // The backend rejected a detail the client-side checks allowed: say which, and how to fix it.
      if (result.fields.username) {
        return { error: "That username can't be used. Edit it: 3 to 32 letters, numbers, dots, dashes or underscores." }
      }
      if (result.fields.phone) return { error: `${PHONE_ERROR} Edit it on the previous step.` }
      return { error: "Something in your order details wasn't accepted. Edit them and try again." }
    case "blocked":
      return { error: "We can't take this order. If you think that's a mistake, contact support." }
    case "idempotency_conflict":
      await clearDraft()
      redirect(`/buy/${pkg.id}`)
  }
}
