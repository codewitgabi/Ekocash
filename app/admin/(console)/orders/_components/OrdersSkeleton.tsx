import { Skeleton } from "@/components/ui/skeleton"

export function OrdersSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4 p-4 sm:p-6">
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-16 w-full" />
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  )
}
