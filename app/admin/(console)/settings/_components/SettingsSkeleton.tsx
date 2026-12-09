import { Skeleton } from "@/components/ui/skeleton"

export function SettingsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4 p-4 sm:p-6">
      <Skeleton className="h-7 w-28" />
      <Skeleton className="h-9 w-80" />
      <Skeleton className="h-72 w-full max-w-3xl" />
    </div>
  )
}
