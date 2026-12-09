"use client"

import { useEffect } from "react"

import { useCountdown } from "@/hooks/useCountdown"
import { cn } from "@/lib/utils"

/** "29:41", counting down to a server time. Calls onDone once at zero. */
export function Countdown({
  endsAt,
  serverNow,
  onDone,
  className,
}: {
  endsAt: number
  serverNow: number
  onDone?: () => void
  className?: string
}) {
  const seconds = useCountdown(endsAt, serverNow)

  useEffect(() => {
    if (seconds === 0) onDone?.()
  }, [seconds, onDone])

  const m = Math.floor(seconds / 60)
  const s = String(seconds % 60).padStart(2, "0")
  return (
    <time dateTime={`PT${m}M${s}S`} className={cn("data", className)}>
      {m}:{s}
    </time>
  )
}
