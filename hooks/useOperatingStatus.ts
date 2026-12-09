"use client"

import { useSyncExternalStore } from "react"

const lagosClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number)
  return h * 60 + m
}

function lagosMinutesNow() {
  return toMinutes(lagosClock.format(new Date()))
}

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 30_000)
  return () => window.clearInterval(id)
}

/**
 * Whether deliveries are running right now, in Lagos time. Returns null on
 * the server and during hydration, so callers render a neutral state first.
 */
export function useOperatingStatus(opensAt: string, closesAt: string) {
  return useSyncExternalStore(
    subscribe,
    () => {
      const now = lagosMinutesNow()
      return now >= toMinutes(opensAt) && now < toMinutes(closesAt) ? "open" : "closed"
    },
    () => null
  )
}

/** "09:00" → "9am", "21:30" → "9:30pm" */
export function formatClockLabel(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number)
  const suffix = h < 12 ? "am" : "pm"
  const hour = h % 12 === 0 ? 12 : h % 12
  return m === 0 ? `${hour}${suffix}` : `${hour}:${String(m).padStart(2, "0")}${suffix}`
}
