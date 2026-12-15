import { Skeleton } from "@/components/ui/skeleton"

export function PopupsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4 p-4 sm:p-6">
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-9 w-64 max-w-full" />
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-40 w-full" />
      ))}
    </div>
  )
}
