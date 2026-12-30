import Link from "next/link"

import { Price } from "@/components/order/Price"
import { Units } from "@/components/order/Units"
import { buttonVariants } from "@/components/ui/button"
import type { Country } from "@/lib/money"
import { priceFor, type GamePackage } from "@/lib/packages"
import { cn } from "@/lib/utils"

/** One tap back into the buy flow with the package from the last order. */
export function BuyAgain({ pkg, country }: { pkg: GamePackage; country: Country }) {
  const price = priceFor(pkg, country)
  return (
    <section
      aria-labelledby="buy-again-title"
      className="flex flex-col gap-4 rounded-3xl bg-muted px-6 py-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h2 id="buy-again-title" className="text-sm text-muted-foreground">
          Buy again · {pkg.name} package
        </h2>
        <p className="mt-1 text-xl">
          <Units value={pkg.units} short /> Game Naira for <Price {...price} short />
        </p>
      </div>
      <Link href={`/buy/${pkg.id}`} className={cn(buttonVariants({ size: "lg" }), "rounded-full px-8")}>
        Buy again
      </Link>
    </section>
  )
}
