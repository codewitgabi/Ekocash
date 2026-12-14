"use client"

import Link from "next/link"
import { ChevronRightIcon } from "lucide-react"

import { StatusChip } from "@/components/order/StatusChip"
import { Units } from "@/components/order/Units"
import { useOrderStatus } from "@/hooks/useOrderStatus"
import type { PublicOrder } from "@/lib/order-types"

/** Orders that aren't finished yet, each with a status chip that keeps itself current. */
export function ActiveOrders({ orders, total = orders.length }: { orders: PublicOrder[]; total?: number }) {
  if (orders.length === 0) return null

  return (
    <section aria-labelledby="active-title">
      <h2 id="active-title" className="mb-4 text-lg font-medium">
        In progress
      </h2>
      <ul className="flex flex-col gap-3">
        {orders.map((order) => (
          <ActiveOrder key={order.ref} initial={order} />
        ))}
      </ul>
      {total > orders.length && (
        <Link
          href="/account/orders?filter=active"
          className="mt-4 inline-flex h-11 items-center text-sm font-medium text-link underline-offset-4 hover:underline"
        >
          See all {total} in progress
        </Link>
      )}
    </section>
  )
}

function ActiveOrder({ initial }: { initial: PublicOrder }) {
  const { order } = useOrderStatus(initial, { intervalMs: 10_000 })

  return (
    <li>
      <Link
        href={`/orders/${order.ref}`}
        className="flex min-h-16 items-center gap-4 rounded-2xl border px-5 py-4 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-sm data">{order.ref}</span>
          <span className="text-sm text-muted-foreground">
            <Units value={order.units} /> Game Naira to <span className="data [overflow-wrap:anywhere]">{order.username}</span>
          </span>
        </span>
        <StatusChip status={order.status} />
        <ChevronRightIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  )
}
