"use client"

import { useCallback, useRef, useState } from "react"

import { loadDeliveryDetail, type DeliveryDetail } from "../actions"

export type DeliveryDetailState = {
  ref: string | null
  isOpen: boolean
  detail: DeliveryDetail | null
  failed: boolean
  open: (ref: string) => void
  close: () => void
  reload: () => void
}

/** Which delivery the drawer shows, and its order loaded on demand. A slower earlier load never overwrites a later one. */
export function useDeliveryDetail(): DeliveryDetailState {
  const [ref, setRef] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [detail, setDetail] = useState<DeliveryDetail | null>(null)
  const [failed, setFailed] = useState(false)
  const latest = useRef(0)

  const load = useCallback(async (orderRef: string) => {
    const id = ++latest.current
    setFailed(false)
    const result = await loadDeliveryDetail(orderRef).catch(() => null)
    if (id !== latest.current) return
    setDetail(result)
    setFailed(result === null)
  }, [])

  const open = useCallback(
    (orderRef: string) => {
      setRef(orderRef)
      setDetail(null)
      setIsOpen(true)
      void load(orderRef)
    },
    [load]
  )

  const close = useCallback(() => {
    latest.current++
    setIsOpen(false)
  }, [])

  // Clear what's shown first, so the drawer never offers Resolve again for a decision already made.
  const reload = useCallback(() => {
    if (!ref) return
    setDetail(null)
    void load(ref)
  }, [load, ref])

  return { ref, isOpen, detail, failed, open, close, reload }
}
