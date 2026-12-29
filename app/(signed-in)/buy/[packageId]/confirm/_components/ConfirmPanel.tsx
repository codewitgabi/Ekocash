import { notFound, redirect } from "next/navigation"
import { TriangleAlertIcon } from "lucide-react"

import { Units } from "@/components/order/Units"
import { requireBuyer } from "@/lib/auth/customer"
import { getDraft } from "@/lib/buy/draft"
import { checkBuyLimits } from "@/lib/buy/limits"
import { CURRENCY_NAMES, type Currency } from "@/lib/money"
import { getPackage, packagePrice } from "@/lib/packages"
import { getSiteSettings } from "@/lib/settings"

import { ConfirmForm } from "./ConfirmForm"

/** "You're sending X to Y", the can't-undo warning and the final tick. */
export async function ConfirmPanel({ params }: { params: Promise<{ packageId: string }> }) {
  const { packageId } = await params
  const pkg = await getPackage(packageId)
  if (!pkg) notFound()

  const { email, profile, session } = await requireBuyer(`/buy/${pkg.id}`)
  if (!pkg.available) redirect(`/packages?unavailable=${pkg.id}`)

  const [draft, { gameName }, limits] = await Promise.all([getDraft(), getSiteSettings(), checkBuyLimits(session, pkg, profile.country)])
  if (!draft || draft.email !== email || draft.packageId !== pkg.id) redirect(`/buy/${pkg.id}`)

  // Naira always; cedis while they're on sale. Checkout starts on the account's own currency unless it's over a cap.
  const prices = (["NGN", "GHS"] as const satisfies Currency[]).flatMap((currency) => {
    const amount = packagePrice(pkg, currency)
    return amount === null ? [] : [{ currency, label: CURRENCY_NAMES[currency], amount }]
  })

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-heading text-[2rem] leading-tight font-normal tracking-[-0.01em] text-balance sm:text-[2.6rem]">
        You&apos;re sending <Units value={pkg.units} className="font-heading" /> Game Naira to
        <span className="mt-3 block rounded-2xl bg-muted px-5 py-4 text-3xl data [overflow-wrap:anywhere] sm:text-4xl">
          {draft.username}
        </span>
      </h1>

      <div role="note" className="flex gap-3 rounded-2xl bg-warning-soft px-5 py-4 text-warning">
        <TriangleAlertIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <div className="flex flex-col gap-2">
          <p className="font-semibold">In-game transfers can&apos;t be undone.</p>
          <p>If the username is wrong, the Game Naira goes to someone else and we can&apos;t get it back.</p>
        </div>
      </div>

      <p className="text-muted-foreground">
        If {gameName} lets you block incoming transfers, make sure they&apos;re switched on in your game settings.
      </p>

      <ConfirmForm
        packageId={pkg.id}
        gameName={gameName}
        prices={prices}
        preferred={limits.currency}
        cediUnavailable={profile.country === "GH" && pkg.pricePesewas === null}
      />
    </div>
  )
}
