"use server"

import { redirect } from "next/navigation"

import { requireBuyer } from "@/lib/auth/customer"
import { clearDraft, getDraft } from "@/lib/buy/draft"
import { requireOrderingOpen } from "@/lib/buy/ordering"
import { checkOrderLimits } from "@/lib/buy/limits"
import { createOrder } from "@/lib/orders"
import { getPackage } from "@/lib/packages"
import { getSiteSettings } from "@/lib/settings"

export type ConfirmState = { error: string | null }

/** Creates the order at the server's price, then opens checkout. */
export async function placeOrder(packageId: string, _prev: ConfirmState, formData: FormData): Promise<ConfirmState> {
  const pkg = await getPackage(packageId)
  if (!pkg) redirect("/packages")
  const { email } = await requireBuyer(`/buy/${pkg.id}`)
  await requireOrderingOpen()
  if (!pkg.available) redirect(`/packages?unavailable=${pkg.id}`)

  const draft = await getDraft()
  if (!draft || draft.email !== email || draft.packageId !== pkg.id) redirect(`/buy/${pkg.id}`)

  if (formData.get("confirmed") !== "on") {
    return { error: "Tick the box to confirm the username is exactly right." }
  }

  const { limits } = await getSiteSettings()
  const limit = await checkOrderLimits(email, pkg.priceKobo, limits)
  if (limit.status === "over") return { error: limit.message }

  const order = createOrder({
    email,
    packageId: pkg.id,
    packageName: pkg.name,
    units: pkg.units,
    priceKobo: pkg.priceKobo,
    username: draft.username,
    phone: draft.phone,
  })
  await clearDraft()
  redirect(`/checkout/${order.ref}`)
}
