import Link from "next/link"
import { SearchXIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"

/** Unknown order (or one this staff member can't see). */
export default function ConsoleNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-20 text-center">
      <SearchXIcon aria-hidden="true" className="size-8 text-muted-foreground" />
      <h1 className="text-xl font-semibold">Not found</h1>
      <p className="text-sm text-muted-foreground">That page or order doesn&apos;t exist, or it isn&apos;t one you can see.</p>
      <Link href="/admin/orders" className={buttonVariants({ variant: "outline", size: "sm" })}>
        Go to orders
      </Link>
    </div>
  )
}
