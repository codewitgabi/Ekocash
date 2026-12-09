import { PackageBuyLink } from "@/components/packages/PackageBuyLink"
import { PackageCard } from "@/components/packages/PackageCard"
import { PackageCardSkeleton } from "@/components/packages/PackageCardSkeleton"
import { getPackages } from "@/lib/packages"

/** Every package as a ticket card. Sold-out cards show "Back soon". */
export async function PackageGrid() {
  const packages = await getPackages()

  return (
    <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {packages.map((pkg) => (
        <li key={pkg.id}>
          <PackageCard pkg={pkg} className="h-full">
            <PackageBuyLink pkg={pkg} />
          </PackageCard>
        </li>
      ))}
    </ul>
  )
}

export function PackageGridSkeleton() {
  return (
    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <PackageCardSkeleton key={i} />
      ))}
    </div>
  )
}
