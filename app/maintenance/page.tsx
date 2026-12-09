import type { Metadata } from "next"
import { WrenchIcon } from "lucide-react"

import { StatusPage } from "@/components/common/StatusPage"
import { Wordmark } from "@/components/layout/Wordmark"
import { getSiteSettings } from "@/lib/settings"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Back soon · ${brandName}`, robots: { index: false } }
}

/**
 * Full-page message while MAINTENANCE_MODE is on (see proxy.ts). No header
 * or session lookups, so it still renders if the backend is down.
 */
export default async function MaintenancePage() {
  const { brandName, supportEmail } = await getSiteSettings()

  return (
    <main className="flex flex-1 flex-col">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-5 sm:px-8">
        <Wordmark brandName={brandName} />
      </div>
      <div className="flex flex-1 items-center">
        <StatusPage icon={WrenchIcon} title="We'll be right back">
          <p>We&apos;re doing some maintenance and will be back shortly.</p>
          <p className="text-base">
            If you&apos;ve already paid, your order is safe and we&apos;ll pick it up as soon as we&apos;re back. Questions? Email{" "}
            {supportEmail}.
          </p>
        </StatusPage>
      </div>
    </main>
  )
}
