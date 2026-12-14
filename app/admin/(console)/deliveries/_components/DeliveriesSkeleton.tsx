import { Skeleton } from "@/components/ui/skeleton"

export function DeliveriesSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4 p-4 sm:p-6">
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-8 w-80 max-w-full" />
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  )
}
