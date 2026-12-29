import { notFound, redirect } from "next/navigation"

import { requireBuyer } from "@/lib/auth/customer"
import { savedUsernames } from "@/lib/auth/profiles"
import { getDraft } from "@/lib/buy/draft"
import { checkBuyLimits } from "@/lib/buy/limits"
import { getPackage } from "@/lib/packages"
import { formatLocalPhone, phonePlaceholder } from "@/lib/phone"

import { LimitNotice } from "./LimitNotice"
import { PackageSummary } from "./PackageSummary"
import { UsernameForm } from "./UsernameForm"

/** Loads the package, the buyer and any earlier answers, then renders the username step. */
export async function BuyPanel({ params }: { params: Promise<{ packageId: string }> }) {
  const { packageId } = await params
  const pkg = await getPackage(packageId)
  if (!pkg) notFound()

  const { email, profile, session } = await requireBuyer(`/buy/${pkg.id}`)
  if (!pkg.available) redirect(`/packages?unavailable=${pkg.id}`)

  const [{ check: limit }, draft] = await Promise.all([checkBuyLimits(session, pkg, profile.country), getDraft()])
  const earlier = draft?.email === email ? draft : null
  const saved = savedUsernames(profile).map((u) => u.username)

  return (
    <div className="flex flex-col gap-8">
      <PackageSummary pkg={pkg} country={profile.country} />
      {limit.status !== "ok" && <LimitNotice check={limit} />}
      {limit.status !== "over" && (
        <UsernameForm
          packageId={pkg.id}
          email={email}
          defaultUsername={earlier?.username ?? saved[0] ?? ""}
          defaultPhone={formatLocalPhone(earlier?.phone ?? profile.phone)}
          savedUsernames={saved}
          phonePlaceholder={phonePlaceholder(profile.country)}
        />
      )}
    </div>
  )
}
