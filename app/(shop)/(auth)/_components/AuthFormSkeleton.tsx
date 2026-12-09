import { Skeleton } from "@/components/ui/skeleton"

/** Placeholder while a sign-in form reads the request (cookies, ?next=). */
export function AuthFormSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <Skeleton className="h-5 w-28" />
      <Skeleton className="h-12 w-full rounded-xl" />
      <Skeleton className="h-16 w-full rounded-xl" />
      <Skeleton className="h-12 w-full rounded-full" />
    </div>
  )
}
