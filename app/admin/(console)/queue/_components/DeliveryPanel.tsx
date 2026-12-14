"use client"

import { useEffect, useRef, useState } from "react"
import { CopyIcon, PackageOpenIcon, TriangleAlertIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { toast } from "@/components/ui/toast"
import { actingOn } from "@/lib/admin/console-events"
import { CLAIM_MINUTES, type QueueOrder } from "@/lib/admin/queue-types"
import { formatTime } from "@/lib/dates"
import { formatKobo } from "@/lib/money"
import { cn } from "@/lib/utils"

import { keepClaim, release, type QueueActionResult } from "../actions"
import { FailDialog } from "./FailDialog"
import { ProofForm } from "./ProofForm"
import { formatElapsed } from "./useServerClock"

type Run = (action: () => Promise<QueueActionResult>, success?: string) => Promise<boolean>

type Props = {
  order: QueueOrder | null
  lapsed: boolean
  waitingCount: number
  now: number
  pending: boolean
  run: Run
  onClaimNext: () => void
}

const CLAIM_MS = CLAIM_MINUTES * 60_000
/** Offer "Keep it" in the last few minutes of a claim. */
const KEEP_OFFER_MS = 3 * 60_000

async function copy(label: string, value: string) {
  try {
    await navigator.clipboard.writeText(value)
    toast.add({ title: `${label} copied` })
  } catch {
    toast.add({ title: "Couldn't copy", description: "Select the text and copy it instead." })
  }
}

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
}

/** The order this operator is delivering, or a prompt to claim the next one. */
export function DeliveryPanel({ order, lapsed, waitingCount, now, pending, run, onClaimNext }: Props) {
  const proofForm = useRef<HTMLFormElement>(null)
  const [failOpen, setFailOpen] = useState(false)

  // N, U, A, D, F. Ignored while typing or with modifier keys.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat || isTyping(event.target)) return
      if (document.querySelector("[role=dialog]")) return
      const key = event.key.toLowerCase()
      if (key === "n" && (!order || lapsed)) onClaimNext()
      else if (!order) return
      else if (key === "u") void copy("Username", order.username)
      else if (key === "a") void copy("Amount", String(order.units))
      else if (key === "d") proofForm.current?.requestSubmit()
      else if (key === "f") setFailOpen(true)
      else return
      event.preventDefault()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [order, lapsed, onClaimNext])

  if (!order) {
    return (
      <section aria-label="Now delivering" className="flex flex-col items-center gap-3 rounded-lg border bg-card px-6 py-10 text-center">
        <PackageOpenIcon aria-hidden="true" className="size-8 text-muted-foreground" />
        <div>
          <h2 className="font-semibold">Nothing claimed</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {waitingCount > 0 ? `${waitingCount} waiting. Take the oldest one.` : "Waiting for paid orders."}
          </p>
        </div>
        <Button onClick={onClaimNext} loading={pending} disabled={waitingCount === 0}>
          Claim next order
          <Kbd className="ml-1 hidden lg:inline-flex">N</Kbd>
        </Button>
      </section>
    )
  }

  const claimLeft = order.claimedAt ? order.claimedAt + CLAIM_MS - now : 0

  return (
    <section aria-labelledby="delivering-heading" className="flex flex-col gap-5 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="delivering-heading" className="text-sm font-semibold">
            Now delivering
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <span className="data">{order.ref}</span> · paid {formatTime(order.paidAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {order.firstOrder && <Badge variant="secondary">First order</Badge>}
          {!lapsed && (
            <span
              className={cn("text-xs data", claimLeft < KEEP_OFFER_MS ? "text-warning" : "text-muted-foreground")}
              title="Time left on your claim"
            >
              {formatElapsed(claimLeft)} left
            </span>
          )}
        </div>
      </div>

      {(lapsed || claimLeft < KEEP_OFFER_MS) && (
        <Alert>
          <TriangleAlertIcon />
          <AlertTitle>{lapsed ? "Your claim ran out" : "Your claim is about to run out"}</AlertTitle>
          <AlertDescription>
            <p>
              {lapsed
                ? "It's back in the queue. If you've already sent the game cash, record it now. Otherwise keep it or let someone else take it."
                : "Keep it if you're still delivering, so nobody else picks it up."}
            </p>
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              loading={pending}
              onClick={() => run(() => keepClaim(order.ref), "Claim kept")}
            >
              Keep it
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <BigValue label="Send to username" value={order.username} shortcut="U" onCopy={() => copy("Username", order.username)} />
      <BigValue label="Game Naira to send" value={String(order.units)} shortcut="A" onCopy={() => copy("Amount", String(order.units))} />
      <p className="-mt-2 text-xs text-muted-foreground">
        {order.packageName} · customer paid {formatKobo(order.totalKobo)}
        {order.sendFrom && (
          <>
            {" · "}send from <span className="font-medium text-foreground">{order.sendFrom}</span>
          </>
        )}
      </p>

      <ProofForm key={order.ref} formRef={proofForm} order={order} pending={pending} run={run} />

      <div className="flex flex-wrap gap-2 border-t pt-4">
        <FailDialog key={order.ref} order={order} open={failOpen} onOpenChange={setFailOpen} pending={pending} run={run} />
        {!lapsed && (
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() =>
              run(
                actingOn(order.ref, () => release(order.ref)),
                "Back in the queue"
              )
            }
          >
            Release claim
          </Button>
        )}
      </div>
    </section>
  )
}

function BigValue({ label, value, shortcut, onCopy }: { label: string; value: string; shortcut: string; onCopy: () => void }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <span className="block text-xs text-muted-foreground">{label}</span>
        <span className="block text-3xl leading-tight data font-semibold [overflow-wrap:anywhere]">{value}</span>
      </div>
      <Button type="button" variant="outline" onClick={onCopy} className="shrink-0">
        <CopyIcon data-icon="inline-start" />
        Copy
        <Kbd className="ml-1 hidden lg:inline-flex">{shortcut}</Kbd>
        <span className="sr-only"> {label.toLowerCase()}</span>
      </Button>
    </div>
  )
}
