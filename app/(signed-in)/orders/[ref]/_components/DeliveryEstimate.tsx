"use client"

import { ClockIcon } from "lucide-react"

import { formatClockLabel, useOperatingStatus } from "@/hooks/useOperatingStatus"

export type DeliveryHours = {
  label: string
  opensAt: string
  closesAt: string
  /** Only set once real delivery data exists. */
  averageMinutes: number | null
}

/** "Usually within X min during [HOURS]", or the next opening time while the shop is closed. */
export function DeliveryEstimate({ hours }: { hours: DeliveryHours }) {
  const status = useOperatingStatus(hours.opensAt, hours.closesAt)

  const text =
    status === "closed"
      ? `We're closed right now. We'll deliver from ${formatClockLabel(hours.opensAt)}.`
      : hours.averageMinutes !== null
        ? `Usually within ${hours.averageMinutes} minutes during ${hours.label}.`
        : `We deliver during ${hours.label}. This page updates by itself.`

  return (
    <p className="flex items-start gap-3 rounded-2xl bg-secondary px-5 py-4 text-secondary-foreground">
      <ClockIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      {text}
    </p>
  )
}
