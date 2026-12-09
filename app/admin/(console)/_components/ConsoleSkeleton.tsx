import { Skeleton } from "@/components/ui/skeleton"

/** Placeholder while the console checks who's signed in. */
export function ConsoleSkeleton() {
  return (
    <div aria-hidden="true" className="flex min-h-svh">
      <div className="hidden w-64 shrink-0 flex-col gap-3 border-r bg-sidebar p-4 md:flex">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="mt-4 h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
      <div className="flex flex-1 flex-col gap-4 p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-28 w-full" />
      </div>
    </div>
  )
}
