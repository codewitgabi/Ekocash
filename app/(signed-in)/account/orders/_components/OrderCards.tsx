import Link from "next/link"

import { Price } from "@/components/order/Price"
import { StatusChip } from "@/components/order/StatusChip"
import { Units } from "@/components/order/Units"
import { formatDate } from "@/lib/dates"
import type { PublicOrder } from "@/lib/order-types"
import { cn } from "@/lib/utils"

/** Mobile list: one tappable card per order. */
export function OrderCards({ orders, className }: { orders: PublicOrder[]; className?: string }) {
  return (
    <ul className={cn("flex flex-col gap-3", className)}>
      {orders.map((order) => (
        <li key={order.ref}>
          <Link
            href={`/orders/${order.ref}`}
            className="flex flex-col gap-3 rounded-2xl border px-5 py-4 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="flex items-center justify-between gap-3">
              <span className="text-sm data">{order.ref}</span>
              <StatusChip status={order.status} />
            </span>
            <span className="flex items-end justify-between gap-3 text-sm">
              <span className="flex min-w-0 flex-col gap-0.5 text-muted-foreground">
                <span>
                  {order.packageName} · <Units value={order.units} /> to{" "}
                  <span className="data [overflow-wrap:anywhere] text-foreground">{order.username}</span>
                </span>
                <span>{formatDate(order.createdAt)}</span>
              </span>
              <Price amount={order.paidKobo ?? order.totalKobo} currency={order.currency} className="shrink-0 text-base" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
