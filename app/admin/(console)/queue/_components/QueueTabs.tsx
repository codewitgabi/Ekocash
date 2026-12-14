"use client"

import { InboxIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SLA_LATE_MINUTES, SLA_WARN_MINUTES, type QueueOrder, type QueueSnapshot } from "@/lib/admin/queue-types"
import { formatTime } from "@/lib/dates"
import { formatUnits } from "@/lib/money"
import { cn } from "@/lib/utils"

import { formatElapsed } from "./useServerClock"

type Props = {
  snapshot: QueueSnapshot
  now: number
  staffId: string
  pending: boolean
  onClaim: (ref: string) => void
}

/** Queued / Mine / Flagged lists. */
export function QueueTabs({ snapshot, now, staffId, pending, onClaim }: Props) {
  const canClaim = snapshot.current === null || snapshot.currentLapsed

  return (
    <Tabs defaultValue="queued">
      <TabsList>
        <TabsTrigger value="queued">
          Queued <Count n={snapshot.queued.length} />
        </TabsTrigger>
        <TabsTrigger value="mine">
          Mine <Count n={snapshot.mine.length} />
        </TabsTrigger>
        <TabsTrigger value="flagged">
          Flagged <Count n={snapshot.flagged.length} />
        </TabsTrigger>
      </TabsList>

      <TabsContent value="queued" className="mt-3">
        <OrderList
          orders={snapshot.queued}
          empty={{ title: "The queue is clear", description: "New paid orders appear here within a few seconds." }}
          render={(order) => (
            <QueueRow order={order} now={now}>
              {order.claimedBy ? (
                <span className="text-xs text-muted-foreground">{order.claimedBy.id === staffId ? "You" : order.claimedBy.name}</span>
              ) : (
                canClaim && (
                  <Button size="sm" variant="outline" disabled={pending} onClick={() => onClaim(order.ref)}>
                    Claim
                  </Button>
                )
              )}
            </QueueRow>
          )}
        />
      </TabsContent>

      <TabsContent value="mine" className="mt-3">
        <OrderList
          orders={snapshot.mine}
          empty={{ title: "Nothing yet today", description: "Orders you claim and finish today show here." }}
          render={(order) => (
            <QueueRow order={order} now={now}>
              <FinishedLabel order={order} />
            </QueueRow>
          )}
        />
      </TabsContent>

      <TabsContent value="flagged" className="mt-3">
        <OrderList
          orders={snapshot.flagged}
          empty={{ title: "Nothing flagged", description: "Orders held for a check before delivery show here." }}
          render={(order) => (
            <QueueRow order={order} now={now}>
              <span className="text-xs text-warning">{order.flagReason ?? "Held for a check"}</span>
            </QueueRow>
          )}
        />
      </TabsContent>
    </Tabs>
  )
}

function Count({ n }: { n: number }) {
  return <span className="ml-1 text-xs data text-muted-foreground">{n}</span>
}

function OrderList({
  orders,
  empty,
  render,
}: {
  orders: QueueOrder[]
  empty: { title: string; description: string }
  render: (order: QueueOrder) => React.ReactNode
}) {
  if (orders.length === 0) {
    return (
      <Empty className="rounded-lg border py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <InboxIcon />
          </EmptyMedia>
          <EmptyTitle>{empty.title}</EmptyTitle>
          <EmptyDescription>{empty.description}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {orders.map((order) => (
        <li key={order.ref}>{render(order)}</li>
      ))}
    </ul>
  )
}

/** Time since payment, amber after SLA_WARN_MINUTES and red after SLA_LATE_MINUTES. */
function Waited({ paidAt, now, done }: { paidAt: number; now: number; done: number | null }) {
  const minutes = ((done ?? now) - paidAt) / 60_000
  return (
    <span
      className={cn(
        "w-14 shrink-0 text-sm data tabular-nums",
        !done && minutes >= SLA_LATE_MINUTES && "font-semibold text-destructive",
        !done && minutes >= SLA_WARN_MINUTES && minutes < SLA_LATE_MINUTES && "text-warning",
        done && "text-muted-foreground"
      )}
      title={done ? "Paid to finished" : "Time since payment"}
    >
      {formatElapsed((done ?? now) - paidAt)}
    </span>
  )
}

function QueueRow({ order, now, children }: { order: QueueOrder; now: number; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5">
      <Waited paidAt={order.paidAt} now={now} done={order.finishedAt} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="truncate data font-medium">{order.username}</span>
          {order.firstOrder && <Badge variant="secondary">First order</Badge>}
          {order.status === "DELIVERING" && <Badge>Delivering</Badge>}
        </div>
        <div className="text-xs text-muted-foreground">
          <span className="data">{formatUnits(order.units)}</span> · {order.packageName} · <span className="data">{order.ref}</span>
        </div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function FinishedLabel({ order }: { order: QueueOrder }) {
  if (order.status === "DELIVERED")
    return <span className="text-xs text-success">Delivered {order.finishedAt && formatTime(order.finishedAt)}</span>
  if (order.status === "DELIVERY_FAILED")
    return <span className="text-xs text-destructive">Failed {order.finishedAt && formatTime(order.finishedAt)}</span>
  return <span className="text-xs text-muted-foreground">In progress</span>
}
