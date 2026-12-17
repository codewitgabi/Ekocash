"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"

import { toast } from "@/components/ui/toast"
import { playChime, unlockSoundOnInteraction } from "@/lib/admin/alert-sound"
import { announceAlert, isOwnAction } from "@/lib/admin/console-events"
import { syncPush } from "@/lib/admin/push-client"
import { describeAlert, parseAlert } from "@/lib/admin/staff-alerts"

/** No bytes for this long (the backend pings every 20 s) means the connection died quietly. */
const SILENCE_MS = 45_000
const MAX_BACKOFF_MS = 60_000
/** A tab hidden this long lets its stream go (each open stream costs the backend); push covers the gap. */
const HIDDEN_CLOSE_MS = 5 * 60_000

/**
 * Listens on the /admin/events stream while the console is open. Each alert
 * shows a pop-up with a chime, refreshes the page and sidebar counts, and adds
 * to a count in the tab title while the tab is in the background. Renders nothing.
 */
export function StaffAlerts() {
  const router = useRouter()
  const routerRef = useRef(router)
  useEffect(() => {
    routerRef.current = router
  }, [router])

  useEffect(() => {
    unlockSoundOnInteraction()
    void syncPush()

    let stopped = false
    /** Signed out or a role without alerts: nothing reconnects until the next page load. */
    let refused = false
    /** Closed while the tab is hidden; reopens when it's seen again. */
    let paused = false
    let generation = 0
    let hiddenTimer: ReturnType<typeof setTimeout> | undefined
    let controller: AbortController | null = null
    let lastId: string | null = null
    let backoff = 5_000
    let retryTimer: ReturnType<typeof setTimeout> | undefined
    let unseen = 0
    let refreshTimer: ReturnType<typeof setTimeout> | undefined
    const seen = new Set<string>()
    const baseTitle = () => document.title.replace(/^\(\d+\) /, "")

    // Several alerts in a burst make one refresh.
    const refreshSoon = () => {
      clearTimeout(refreshTimer)
      refreshTimer = setTimeout(() => routerRef.current.refresh(), 400)
    }

    // A refresh that fires mid-navigation cancels it; the new page loads fresh data anyway.
    const go = (href: string) => {
      clearTimeout(refreshTimer)
      routerRef.current.push(href)
    }

    // A tapped notification asks an open console to go to the right page.
    const onWorkerMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; url?: string } | null
      if (data?.type === "open" && typeof data.url === "string" && data.url.startsWith("/admin")) go(data.url)
    }
    navigator.serviceWorker?.addEventListener("message", onWorkerMessage)

    const onVisibility = () => {
      if (document.visibilityState !== "visible") {
        clearTimeout(hiddenTimer)
        hiddenTimer = setTimeout(() => {
          paused = true
          clearTimeout(retryTimer)
          controller?.abort()
        }, HIDDEN_CLOSE_MS)
        return
      }
      clearTimeout(hiddenTimer)
      unseen = 0
      document.title = baseTitle()
      if (paused && !refused && !stopped) {
        paused = false
        clearTimeout(retryTimer)
        backoff = 5_000
        void listen()
      }
    }
    document.addEventListener("visibilitychange", onVisibility)

    const handle = (data: string) => {
      const alert = parseAlert(data)
      if (!alert || seen.has(alert.id)) return
      seen.add(alert.id)
      if (seen.size > 200) seen.delete(seen.values().next().value as string)
      refreshSoon()
      announceAlert()
      // This staff member's own approve, release or fail: the page already confirmed it.
      if (alert.order && isOwnAction(alert.order.ref)) return
      const text = describeAlert(alert)
      if (!text) return
      const id = toast.add({
        // A repeat of an urgent alert updates the one still showing instead of stacking.
        id: text.urgent ? `${alert.type}:${alert.reason}` : undefined,
        title: text.title,
        description: text.body,
        type: text.tone,
        priority: "high",
        // 0 keeps it up until it's opened or closed.
        timeout: text.urgent ? 0 : 15_000,
        actionProps: {
          children: "Open",
          onClick: () => {
            toast.close(id)
            go(text.href)
          },
        },
      })
      if (document.visibilityState === "visible") {
        playChime()
      } else {
        unseen += 1
        document.title = `(${unseen}) ${baseTitle()}`
      }
    }

    async function listen() {
      const run = ++generation
      controller = new AbortController()
      const { signal } = controller
      let silence: ReturnType<typeof setTimeout> | undefined
      const resetSilence = () => {
        clearTimeout(silence)
        silence = setTimeout(() => controller?.abort(), SILENCE_MS)
      }
      let status = 0
      const startedAt = Date.now()
      try {
        const res = await fetch("/admin/events", {
          signal,
          cache: "no-store",
          headers: { accept: "text/event-stream", ...(lastId ? { "last-event-id": lastId } : {}) },
        })
        status = res.status
        if (!res.ok || !res.body) throw new Error(`events ${res.status}`)
        // Whatever happened while disconnected is in the page data.
        if (lastId) refreshSoon()
        resetSilence()

        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
        let buffer = ""
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          resetSilence()
          backoff = 5_000
          buffer += value.replace(/\r\n?/g, "\n")
          let end
          while ((end = buffer.indexOf("\n\n")) !== -1) {
            const block = buffer.slice(0, end)
            buffer = buffer.slice(end + 2)
            let id: string | null = null
            const data: string[] = []
            for (const line of block.split("\n")) {
              if (line.startsWith("id:")) id = line.slice(3).trim()
              else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""))
            }
            if (id) lastId = id
            if (data.length) handle(data.join("\n"))
          }
        }
      } catch {
        // Closed, aborted or refused: decided below.
      } finally {
        clearTimeout(silence)
      }
      // Unmounted, paused while hidden, or replaced by a newer connection.
      if (stopped || paused || run !== generation) return
      // Signed out, a role without alerts, or alerts not set up yet: stop until the next page load.
      if ([401, 403, 404].includes(status)) {
        refused = true
        return
      }
      // A planned end of stream (after minutes) reconnects at once; failures and quick drops back off.
      const planned = status === 200 && Date.now() - startedAt > 30_000
      const wait = planned ? 500 : backoff
      if (!planned) backoff = Math.min(backoff * 2, MAX_BACKOFF_MS)
      retryTimer = setTimeout(() => void listen(), wait)
    }
    void listen()
    onVisibility()

    return () => {
      stopped = true
      controller?.abort()
      clearTimeout(retryTimer)
      clearTimeout(refreshTimer)
      clearTimeout(hiddenTimer)
      document.removeEventListener("visibilitychange", onVisibility)
      navigator.serviceWorker?.removeEventListener("message", onWorkerMessage)
    }
  }, [])

  return null
}
