"use client"

import { useCallback } from "react"
import { useRouter } from "next/navigation"
import { TimerIcon } from "lucide-react"

import { Countdown } from "@/components/common/Countdown"

/** "Pay within 29:41". At zero, reloads the page so the expired state shows. */
export function PayCountdown({ endsAt, serverNow }: { endsAt: number; serverNow: number }) {
  const router = useRouter()
  const onDone = useCallback(() => router.refresh(), [router])

  return (
    <p className="flex items-center gap-2 rounded-2xl bg-secondary px-5 py-3 text-secondary-foreground">
      <TimerIcon aria-hidden="true" className="size-5 shrink-0" />
      <span>
        Pay within <Countdown endsAt={endsAt} serverNow={serverNow} onDone={onDone} className="text-lg" />
      </span>
    </p>
  )
}
