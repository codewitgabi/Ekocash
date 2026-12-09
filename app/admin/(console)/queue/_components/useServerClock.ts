"use client"

import { useCallback, useSyncExternalStore } from "react"

function subscribe(onTick: () => void) {
  const id = window.setInterval(onTick, 1000)
  return () => window.clearInterval(id)
}

/**
 * The server's current time, ticking each second. `offset` is server time
 * minus this device's time, measured from the last queue update.
 */
export function useServerClock(offset: number, serverNow: number): number {
  const read = useCallback(() => Math.floor((Date.now() + offset) / 1000) * 1000, [offset])
  return useSyncExternalStore(subscribe, read, () => serverNow)
}

/** 75_000 → "1:15"; 3_725_000 → "1:02:05" */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, "0")
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`
}
