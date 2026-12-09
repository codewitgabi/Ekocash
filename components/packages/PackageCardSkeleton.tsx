import { Skeleton } from "@/components/ui/skeleton"

/** Loading placeholder with the same footprint as PackageCard. */
export function PackageCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-5 rounded-3xl bg-muted p-6">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-12 w-40" />
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-4 h-10 w-full" />
    </div>
  )
}
