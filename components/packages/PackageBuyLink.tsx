import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { formatUnits } from "@/lib/money"
import type { GamePackage } from "@/lib/packages"

/**
 * The Buy action on a PackageCard. Its ::after covers the whole card, so
 * the card is one big tap target.
 */
export function PackageBuyLink({ pkg }: { pkg: GamePackage }) {
  return (
    <Link
      href={`/buy/${pkg.id}`}
      className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand px-5 text-sm font-medium text-brand-foreground outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:transition-transform [&_svg]:duration-200 hover:[&_svg]:translate-x-1"
    >
      Buy
      <span className="sr-only">
        {" "}
        {pkg.name}, {formatUnits(pkg.units)} Game Naira
      </span>
      <ArrowRightIcon aria-hidden="true" className="size-4" />
    </Link>
  )
}
