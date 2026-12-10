import Link from "next/link"
import { redirect } from "next/navigation"
import type { Metadata } from "next"
import { MoonStarIcon } from "lucide-react"

import { StatusPage } from "@/components/common/StatusPage"
import { buttonVariants } from "@/components/ui/button"
import { getSiteSettings } from "@/lib/settings"
import { cn } from "@/lib/utils"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `We're closed · ${brandName}` }
}

/** Shown while an admin has closed the shop. Open shop: back to packages. */
export default async function ClosedPage() {
  const { closure, supportEmail } = await getSiteSettings()
  if (!closure) redirect("/packages")

  const queue = closure.ordering === "queue"

  return (
    <StatusPage
      icon={MoonStarIcon}
      title="We're closed right now"
      actions={
        <>
          {queue && (
            <Link href="/packages" className={cn(buttonVariants({ size: "lg" }), "rounded-full px-8")}>
              Order now
            </Link>
          )}
          <Link href="/track" className={cn(buttonVariants({ variant: queue ? "outline" : "default", size: "lg" }), "rounded-full px-8")}>
            Track an order
          </Link>
        </>
      }
    >
      <p>
        {closure.reopensLabel ? (
          <>
            We&apos;re back <span className="text-foreground">{closure.reopensLabel}</span>.{" "}
            {queue ? "Orders placed now are delivered when we open." : "New orders are paused until then."}
          </>
        ) : queue ? (
          "We're closed for now. Orders placed now are delivered when we open."
        ) : (
          "We're closed for now, so new orders are paused."
        )}
      </p>
      <p className="text-base">Orders you&apos;ve already paid for are safe. Questions? Email {supportEmail}.</p>
    </StatusPage>
  )
}
