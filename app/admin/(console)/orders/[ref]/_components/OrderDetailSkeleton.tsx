import { Skeleton } from "@/components/ui/skeleton"

export function OrderDetailSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4 p-4 sm:p-6">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-8 w-56" />
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-44" />
        ))}
      </div>
    </div>
  )
}
