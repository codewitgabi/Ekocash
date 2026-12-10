import Link from "next/link"

import { LogOutButton } from "@/components/layout/LogOutButton"
import { buttonVariants } from "@/components/ui/button"
import { peekSession } from "@/lib/auth/session"
import { cn } from "@/lib/utils"

const rowLink =
  "flex h-12 items-center rounded-xl px-3 font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"

/** Bottom of the mobile menu: account links and Log out, or Log in. */
export async function MobileAccount() {
  const session = await peekSession()

  if (!session) {
    return (
      <Link href="/login" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full rounded-full")}>
        Log in
      </Link>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <p className="truncate px-3 pb-2 text-sm text-muted-foreground">{session.email}</p>
      <Link href="/account/orders" className={rowLink}>
        My orders
      </Link>
      <Link href="/account/profile" className={rowLink}>
        Profile
      </Link>
      <LogOutButton className="mt-3" />
    </div>
  )
}
