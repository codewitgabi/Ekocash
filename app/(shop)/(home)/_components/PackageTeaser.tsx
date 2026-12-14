import { Suspense } from "react"
import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { PackageCardSkeleton } from "@/components/packages/PackageCardSkeleton"
import { cn } from "@/lib/utils"

import { PackageTeaserGrid } from "./PackageTeaserGrid"
import { SectionHeading } from "./SectionHeading"

/** The most popular packages, linking into the buy flow, plus "View all". */
export function PackageTeaser() {
  return (
    <section id="packages" aria-labelledby="packages-title" className="py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          id="packages-title"
          title={
            <>
              Pick your <em>package</em>
            </>
          }
        >
          Every price is fixed upfront. You see the exact total before you pay.
        </SectionHeading>
      </div>

      <Suspense fallback={<GridSkeleton />}>
        <PackageTeaserGrid />
      </Suspense>

      <div className="mt-10 flex justify-center px-5">
        <Link href="/packages" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "btn-arrow rounded-full")}>
          View all packages
          <ArrowRightIcon data-icon="inline-end" />
        </Link>
      </div>
    </section>
  )
}

function GridSkeleton() {
  return (
    <div className="mx-auto mt-12 grid max-w-6xl gap-4 px-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <PackageCardSkeleton key={i} />
      ))}
    </div>
  )
}
