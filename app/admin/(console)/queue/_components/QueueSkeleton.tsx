import { Skeleton } from "@/components/ui/skeleton"

export function QueueSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-9 w-72" />
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
      <Skeleton className="h-96 w-full" />
    </div>
  )
}
