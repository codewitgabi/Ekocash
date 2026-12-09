import { Skeleton } from "@/components/ui/skeleton"

/** Placeholder while checkout loads the order. */
export function PanelSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <Skeleton className="h-12 w-3/4" />
      <Skeleton className="h-52 w-full rounded-3xl" />
      <Skeleton className="h-12 w-full rounded-2xl" />
      <Skeleton className="h-36 w-full rounded-2xl" />
      <Skeleton className="h-12 w-full rounded-full" />
    </div>
  )
}
