"use client"

import { useCallback, useState, useSyncExternalStore } from "react"

function subscribe(onTick: () => void) {
  const id = window.setInterval(onTick, 250)
  return () => window.clearInterval(id)
}

/**
 * Whole seconds left until `endsAt`, ticking each second. Both times come
 * from the server; the gap between the server clock and this device's clock
 * is measured once, so a wrong phone clock can't skip the wait.
 */
export function useCountdown(endsAt: number, serverNow: number): number {
  const [clockOffset] = useState(() => serverNow - Date.now())

  const read = useCallback(
    (now: number) => Math.max(0, Math.ceil((endsAt - now) / 1000)),
    [endsAt]
  )

  return useSyncExternalStore(
    subscribe,
    () => read(Date.now() + clockOffset),
    () => read(serverNow)
  )
}
