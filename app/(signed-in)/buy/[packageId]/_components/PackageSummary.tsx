import Link from "next/link"

import { Price } from "@/components/order/Price"
import { Units } from "@/components/order/Units"
import type { Country } from "@/lib/money"
import { priceFor, type GamePackage } from "@/lib/packages"

/** The package being bought, with a way back to change it. */
export function PackageSummary({ pkg, country }: { pkg: GamePackage; country: Country }) {
  return (
    <section aria-label="Your package" className="flex items-center justify-between gap-4 rounded-3xl bg-muted px-6 py-5">
      <div>
        <p className="text-sm text-muted-foreground">{pkg.name} package</p>
        <p className="mt-1 text-2xl">
          <Units value={pkg.units} short /> <span className="text-base text-muted-foreground">Game Naira</span>
        </p>
        <p className="mt-1 text-sm">
          for <Price {...priceFor(pkg, country)} short />
        </p>
      </div>
      <Link href="/packages" className="inline-flex h-11 shrink-0 items-center text-sm text-link underline underline-offset-4">
        Change<span className="sr-only"> package</span>
      </Link>
    </section>
  )
}
