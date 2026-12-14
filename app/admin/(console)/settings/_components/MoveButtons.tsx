"use client"

import { useTransition } from "react"
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"

import { movePackageAction } from "../actions"

/** Up and down arrows for one package; says so if a move didn't go through. */
export function MoveButtons({ id, name, first, last }: { id: string; name: string; first: boolean; last: boolean }) {
  const [pending, startTransition] = useTransition()
  const move = (direction: "up" | "down") =>
    startTransition(async () => {
      const error = await movePackageAction(id, direction)
      if (error) toast.add({ title: error })
    })

  return (
    <div className="flex gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={first || pending}
        aria-label={`Move ${name} up`}
        onClick={() => move("up")}
      >
        <ArrowUpIcon />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={last || pending}
        aria-label={`Move ${name} down`}
        onClick={() => move("down")}
      >
        <ArrowDownIcon />
      </Button>
    </div>
  )
}
