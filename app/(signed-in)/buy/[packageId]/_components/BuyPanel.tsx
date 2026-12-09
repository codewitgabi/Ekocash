import { notFound, redirect } from "next/navigation"

import { requireBuyer } from "@/lib/auth/customer"
import { savedUsernames } from "@/lib/auth/profiles"
import { getDraft } from "@/lib/buy/draft"
import { requireOrderingOpen } from "@/lib/buy/ordering"
import { checkOrderLimits } from "@/lib/buy/limits"
import { getPackage } from "@/lib/packages"
import { formatLocalPhone } from "@/lib/phone"
import { getSiteSettings } from "@/lib/settings"

import { LimitNotice } from "./LimitNotice"
import { PackageSummary } from "./PackageSummary"
import { UsernameForm } from "./UsernameForm"

/** Loads the package, the buyer and any earlier answers, then renders the username step. */
export async function BuyPanel({ params }: { params: Promise<{ packageId: string }> }) {
  const { packageId } = await params
  const pkg = await getPackage(packageId)
  if (!pkg) notFound()

  const { email, profile } = await requireBuyer(`/buy/${pkg.id}`)
  await requireOrderingOpen()
  if (!pkg.available) redirect(`/packages?unavailable=${pkg.id}`)

  const [{ limits }, draft] = await Promise.all([getSiteSettings(), getDraft()])
  const limit = await checkOrderLimits(email, pkg.priceKobo, limits)
  const earlier = draft?.email === email ? draft : null
  const saved = savedUsernames(profile).map((u) => u.username)

  return (
    <div className="flex flex-col gap-8">
      <PackageSummary pkg={pkg} />
      {limit.status !== "ok" && <LimitNotice check={limit} />}
      {limit.status !== "over" && (
        <UsernameForm
          packageId={pkg.id}
          email={email}
          defaultUsername={earlier?.username ?? saved[0] ?? ""}
          defaultPhone={formatLocalPhone(earlier?.phone ?? profile.phone)}
          savedUsernames={saved}
        />
      )}
    </div>
  )
}
