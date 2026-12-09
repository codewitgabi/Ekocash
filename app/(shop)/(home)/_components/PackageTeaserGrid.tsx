import { PackageBuyLink } from "@/components/packages/PackageBuyLink"
import { PackageCard } from "@/components/packages/PackageCard"
import { getPackages } from "@/lib/packages"

const TEASER_COUNT = 4

/**
 * Swipeable row on phones, grid from 640px.
 */
export async function PackageTeaserGrid() {
  const packages = (await getPackages()).slice(0, TEASER_COUNT)

  return (
    <ul className="mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-4 [scrollbar-width:none] sm:mx-auto sm:grid sm:max-w-6xl sm:grid-cols-2 sm:overflow-visible sm:px-8 sm:pb-0 lg:grid-cols-4">
      {packages.map((pkg) => (
        <li key={pkg.id} className="w-[78%] max-w-80 shrink-0 snap-start sm:w-auto sm:max-w-none">
          <PackageCard pkg={pkg} className="h-full">
            <PackageBuyLink pkg={pkg} />
          </PackageCard>
        </li>
      ))}
    </ul>
  )
}
