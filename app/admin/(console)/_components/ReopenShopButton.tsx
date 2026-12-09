"use client"

import { useTransition } from "react"

import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"

import { reopenShop } from "../actions"

export function ReopenShopButton() {
  const [pending, startTransition] = useTransition()

  return (
    <Button
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          await reopenShop()
          toast.add({ title: "The shop is open" })
        })
      }
      className="w-full sm:w-auto"
    >
      Reopen the shop
    </Button>
  )
}
