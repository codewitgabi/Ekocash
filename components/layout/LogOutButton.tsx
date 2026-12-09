"use client"

import { useTransition } from "react"

import { Button } from "@/components/ui/button"
import { logOut } from "@/lib/auth/logout"
import { cn } from "@/lib/utils"

/** Full-width "Log out" for the mobile menu. */
export function LogOutButton({ className }: { className?: string }) {
  const [pending, startTransition] = useTransition()

  return (
    <Button
      variant="outline"
      size="lg"
      loading={pending}
      onClick={() => startTransition(() => logOut())}
      className={cn("w-full rounded-full", className)}
    >
      Log out
    </Button>
  )
}
