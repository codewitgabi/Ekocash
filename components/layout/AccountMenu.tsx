"use client"

import { useTransition } from "react"
import Link from "next/link"
import { LogOutIcon, ReceiptTextIcon, UserRoundIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { logOut } from "@/lib/auth/logout"

/** Signed-in avatar (the email's first letter) with My orders, Profile and Log out. */
export function AccountMenu({ email }: { email: string }) {
  const [pending, startTransition] = useTransition()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" aria-label="Your account" className="size-11 rounded-full p-0" />
        }
      >
        <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-brand text-base font-semibold text-brand-foreground uppercase">
          {email.charAt(0)}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{email}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/account/orders" />} className="min-h-10">
          <ReceiptTextIcon />
          My orders
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/account/profile" />} className="min-h-10">
          <UserRoundIcon />
          Profile
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={pending} onClick={() => startTransition(() => logOut())} className="min-h-10">
          <LogOutIcon />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
