import { notFound, redirect } from "next/navigation"
import { TriangleAlertIcon } from "lucide-react"

import { Price } from "@/components/order/Price"
import { Units } from "@/components/order/Units"
import { requireBuyer } from "@/lib/auth/customer"
import { getDraft } from "@/lib/buy/draft"
import { requireOrderingOpen } from "@/lib/buy/ordering"
import { getPackage } from "@/lib/packages"
import { getSiteSettings } from "@/lib/settings"

import { ConfirmForm } from "./ConfirmForm"

/** "You're sending X to Y", the can't-undo warning and the final tick. */
export async function ConfirmPanel({ params }: { params: Promise<{ packageId: string }> }) {
  const { packageId } = await params
  const pkg = await getPackage(packageId)
  if (!pkg) notFound()

  const { email } = await requireBuyer(`/buy/${pkg.id}`)
  await requireOrderingOpen()
  if (!pkg.available) redirect(`/packages?unavailable=${pkg.id}`)

  const [draft, { gameName }] = await Promise.all([getDraft(), getSiteSettings()])
  if (!draft || draft.email !== email || draft.packageId !== pkg.id) redirect(`/buy/${pkg.id}`)

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-heading text-[2rem] leading-tight font-normal tracking-[-0.01em] text-balance sm:text-[2.6rem]">
        You&apos;re sending <Units value={pkg.units} className="font-heading" /> Game Naira to
        <span className="data mt-3 block rounded-2xl bg-muted px-5 py-4 text-3xl [overflow-wrap:anywhere] sm:text-4xl">
          {draft.username}
        </span>
      </h1>
      <p className="-mt-4 text-muted-foreground">
        You&apos;ll pay <Price kobo={pkg.priceKobo} className="text-foreground" /> on the next step.
      </p>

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

      <ConfirmForm packageId={pkg.id} gameName={gameName} />
    </div>
  )
}
