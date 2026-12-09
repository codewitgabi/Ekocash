import { Skeleton } from "@/components/ui/skeleton"

/** Placeholder while an account page loads. */
export function AccountSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <Skeleton className="h-12 w-2/3 max-w-md" />
      <Skeleton className="h-32 w-full rounded-3xl" />
      <Skeleton className="h-32 w-full rounded-3xl" />
    </div>
  )
}
