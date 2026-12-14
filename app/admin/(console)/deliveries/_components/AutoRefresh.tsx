"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

import { onAlert } from "@/lib/admin/console-events"

const REFRESH_MS = 10_000

/** Re-reads the page every 10 s while the tab is visible, at once when it comes back, and on any staff alert. */
export function AutoRefresh() {
  const router = useRouter()

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh()
    }
    const id = window.setInterval(refresh, REFRESH_MS)
    document.addEventListener("visibilitychange", refresh)
    const stopListening = onAlert(refresh)
    return () => {
      window.clearInterval(id)
      document.removeEventListener("visibilitychange", refresh)
      stopListening()
    }
  }, [router])

  return null
}
