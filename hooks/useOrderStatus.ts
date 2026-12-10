"use client"

import { useEffect, useState } from "react"

import { isFinal, type PublicOrder } from "@/lib/order-types"

type Options = {
  intervalMs: number
  /** Stop after this long and report timedOut (e.g. the payment return page). */
  maxMs?: number
  enabled?: boolean
  /** The token from an emailed order link, for viewers who aren't signed in. */
  linkToken?: string | null
}

/**
 * Polls GET /api/orders/[ref] until the order reaches a final status (or
 * maxMs passes). The server's answer is the only source of truth.
 */
export function useOrderStatus(initial: PublicOrder, { intervalMs, maxMs, enabled = true, linkToken = null }: Options) {
  const [order, setOrder] = useState(initial)
  const [timedOut, setTimedOut] = useState(false)
  const final = isFinal(order.status)

  useEffect(() => {
    if (!enabled || final) return
    const started = Date.now()
    let cancelled = false

    const id = window.setInterval(async () => {
      if (maxMs && Date.now() - started >= maxMs) {
        window.clearInterval(id)
        if (!cancelled) setTimedOut(true)
        return
      }
      try {
        const query = linkToken ? `?t=${encodeURIComponent(linkToken)}` : ""
        const res = await fetch(`/api/orders/${encodeURIComponent(initial.ref)}${query}`, { cache: "no-store" })
        if (res.ok && !cancelled) setOrder((await res.json()) as PublicOrder)
      } catch {
        // Offline or a blip: the next tick tries again.
      }
    }, intervalMs)

    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [enabled, final, initial.ref, intervalMs, maxMs, linkToken])

  return { order, timedOut }
}
