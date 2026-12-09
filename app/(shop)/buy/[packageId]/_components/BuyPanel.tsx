import { notFound, redirect } from "next/navigation"

import { requireBuyer } from "@/lib/auth/customer"
import { getDraft } from "@/lib/buy/draft"
import { checkOrderLimits } from "@/lib/buy/limits"
import { getPackage } from "@/lib/packages"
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
  if (!pkg.available) redirect(`/packages?unavailable=${pkg.id}`)

  const [{ limits }, draft] = await Promise.all([getSiteSettings(), getDraft()])
  const limit = await checkOrderLimits(email, pkg.priceKobo, limits)
  const earlier = draft?.email === email ? draft : null

  return (
    <div className="flex flex-col gap-8">
      <PackageSummary pkg={pkg} />
      {limit.status !== "ok" && <LimitNotice check={limit} />}
      {limit.status !== "over" && (
        <UsernameForm
          packageId={pkg.id}
          email={email}
          defaultUsername={earlier?.username ?? profile.savedUsername ?? ""}
          defaultPhone={formatLocalPhone(earlier?.phone ?? profile.phone)}
          savedUsernames={profile.savedUsername ? [profile.savedUsername] : []}
        />
      )}
    </div>
  )
}

/** "+2348031234567" → "08031234567", the way people type it. */
function formatLocalPhone(phone: string | null): string {
  return phone ? `0${phone.slice(4)}` : ""
}
