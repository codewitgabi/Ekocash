"use client"

import { formatClockLabel, useOperatingStatus } from "@/hooks/useOperatingStatus"

/** Under the hero CTA, outside delivery hours only. */
export function ClosedNote({ opensAt, closesAt }: { opensAt: string; closesAt: string }) {
  const status = useOperatingStatus(opensAt, closesAt)
  if (status !== "closed") return null

  return (
    <p className="mt-4 text-sm text-[#f5efea]/70">
      We&apos;re closed right now. Orders placed now are delivered from{" "}
      {formatClockLabel(opensAt)}.
    </p>
  )
}
