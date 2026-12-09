"use client"

import { useEffect, useRef } from "react"

import { toast } from "@/components/ui/toast"
import { useOnline } from "@/hooks/useOnline"

/** Toasts when the connection drops on checkout and order pages, and when it's back. */
export function OfflineNotice() {
  const online = useOnline()
  const wasOffline = useRef(false)

  useEffect(() => {
    if (!online) {
      wasOffline.current = true
      toast.add({ title: "You're offline", description: "We'll keep checking once you're back online. Nothing is lost." })
    } else if (wasOffline.current) {
      wasOffline.current = false
      toast.add({ title: "Back online", description: "Picking up where you left off." })
    }
  }, [online])

  return null
}
