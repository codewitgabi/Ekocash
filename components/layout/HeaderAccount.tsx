import Link from "next/link"

import { AccountMenu } from "@/components/layout/AccountMenu"
import { buttonVariants } from "@/components/ui/button"
import { peekSession } from "@/lib/auth/session"
import { cn } from "@/lib/utils"

/**
 * Header bar: "Log in" when signed out, the account menu when signed in.
 * On mobile the account links live in the menu sheet, so the avatar is hidden.
 */
export async function HeaderAccount() {
  const session = await peekSession()
  if (session) return <AccountMenu email={session.email} className="hidden md:inline-flex" />

  return (
    <Link href="/login" className={cn(buttonVariants({ variant: "outline" }), "h-11 rounded-full px-5")}>
      Log in
    </Link>
  )
}
