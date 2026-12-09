import Link from "next/link"

import { AccountMenu } from "@/components/layout/AccountMenu"
import { buttonVariants } from "@/components/ui/button"
import { getSession } from "@/lib/auth/session"
import { cn } from "@/lib/utils"

/** Header bar: "Log in" when signed out, the account menu when signed in. */
export async function HeaderAccount() {
  const session = await getSession()
  if (session) return <AccountMenu email={session.email} />

  return (
    <Link href="/login" className={cn(buttonVariants({ variant: "outline" }), "h-11 rounded-full px-5")}>
      Log in
    </Link>
  )
}
