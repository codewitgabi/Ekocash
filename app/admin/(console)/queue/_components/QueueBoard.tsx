"use client"

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { BellIcon, BellOffIcon } from "lucide-react"

import { PageHeader } from "@/components/admin/PageHeader"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import type { QueueSnapshot } from "@/lib/admin/queue-types"

import { claim, type QueueActionResult } from "../actions"
import { DeliveryPanel } from "./DeliveryPanel"
import { QueueTabs } from "./QueueTabs"
import { ShortcutHints } from "./ShortcutHints"
import { useNewOrderAlerts } from "./useNewOrderAlerts"
import { useServerClock } from "./useServerClock"

const POLL_MS = 5000

/** Live queue (left) and the order being delivered (right). Polls every 5 s. */
export function QueueBoard({ initial, staffId }: { initial: QueueSnapshot; staffId: string }) {
  const [snapshot, setSnapshot] = useState(initial)
  const [offset, setOffset] = useState(() => initial.serverNow - Date.now())
  const [pending, startTransition] = useTransition()
  const now = useServerClock(offset, snapshot.serverNow)
  const waiting = useMemo(() => snapshot.queued.filter((order) => order.status === "QUEUED"), [snapshot.queued])
  const alerts = useNewOrderAlerts(waiting)
  const busy = useRef(false)
  const router = useRouter()

  const apply = useCallback((next: QueueSnapshot) => {
    setSnapshot(next)
    setOffset(next.serverNow - Date.now())
  }, [])

  /** Runs a queue action, shows its error, and takes the fresh queue it returns. */
  const run = useCallback(
    (action: () => Promise<QueueActionResult>, success?: string) =>
      new Promise<boolean>((resolve) => {
        startTransition(async () => {
          busy.current = true
          try {
            const result = await action()
            apply(result.snapshot)
            if (result.error) toast.add({ title: result.error })
            else if (success) toast.add({ title: success })
            resolve(result.ok)
          } catch {
            toast.add({ title: "That didn't go through. Check your connection and try again." })
            resolve(false)
          } finally {
            busy.current = false
          }
        })
      }),
    [apply]
  )

  useEffect(() => {
    let stopped = false
    const id = window.setInterval(async () => {
      if (busy.current) return
      try {
        const res = await fetch("/admin/queue/feed", { cache: "no-store" })
        if (res.status === 401) router.push("/admin/login")
        if (res.ok && !stopped) apply((await res.json()) as QueueSnapshot)
      } catch {
        // Offline or a blip: the next tick tries again.
      }
    }, POLL_MS)
    return () => {
      stopped = true
      window.clearInterval(id)
    }
  }, [apply, router])

  const claimNext = useCallback(() => run(() => claim(null)), [run])

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <PageHeader
        title="Delivery queue"
        description={`${waiting.length} waiting · oldest first`}
        actions={
          <Button
            variant="outline"
            size="sm"
            aria-pressed={alerts.enabled}
            onClick={() => alerts.setEnabled(!alerts.enabled)}
          >
            {alerts.enabled ? <BellIcon data-icon="inline-start" /> : <BellOffIcon data-icon="inline-start" />}
            {alerts.enabled ? "Alerts on" : "Alerts off"}
          </Button>
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="order-2 min-w-0 lg:order-1">
          <QueueTabs snapshot={snapshot} now={now} staffId={staffId} pending={pending} onClaim={(ref) => run(() => claim(ref))} />
        </div>
        <div className="order-1 flex flex-col gap-3 lg:sticky lg:top-4 lg:order-2">
          <DeliveryPanel
            order={snapshot.current}
            lapsed={snapshot.currentLapsed}
            waitingCount={waiting.length}
            now={now}
            pending={pending}
            run={run}
            onClaimNext={claimNext}
          />
          <ShortcutHints />
        </div>
      </div>
    </div>
  )
}
