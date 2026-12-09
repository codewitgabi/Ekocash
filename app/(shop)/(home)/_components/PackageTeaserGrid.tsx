import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { PackageCard } from "@/components/packages/PackageCard"
import { formatUnits } from "@/lib/money"
import { getPackages } from "@/lib/packages"

const TEASER_COUNT = 4

/**
 * Swipeable row on phones, grid from 640px. The Buy link's ::after covers
 * the whole card, so the card is one big tap target.
 */
export async function PackageTeaserGrid() {
  const packages = (await getPackages()).slice(0, TEASER_COUNT)

  return (
    <ul className="mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-4 [scrollbar-width:none] sm:mx-auto sm:grid sm:max-w-6xl sm:grid-cols-2 sm:overflow-visible sm:px-8 sm:pb-0 lg:grid-cols-4">
      {packages.map((pkg) => (
        <li key={pkg.id} className="w-[78%] max-w-80 shrink-0 snap-start sm:w-auto sm:max-w-none">
          <PackageCard pkg={pkg} className="h-full">
            <Link
              href={`/buy/${pkg.id}`}
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-brand px-5 text-sm font-medium text-brand-foreground outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:transition-transform [&_svg]:duration-200 hover:[&_svg]:translate-x-1"
            >
              Buy
              <span className="sr-only">
                {" "}
                {pkg.name}, {formatUnits(pkg.units)} Game Naira
              </span>
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </Link>
          </PackageCard>
        </li>
      ))}
    </ul>
  )
}
