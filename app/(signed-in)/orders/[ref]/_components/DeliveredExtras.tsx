import Link from "next/link"

import { Units } from "@/components/order/Units"
import { buttonVariants } from "@/components/ui/button"
import { formatDateTime } from "@/lib/dates"
import type { PublicOrder } from "@/lib/order-types"
import { cn } from "@/lib/utils"

/** Once delivered: when it landed, and a quick way to buy the same again. */
export function DeliveredExtras({ order }: { order: PublicOrder }) {
  const deliveredAt = order.events.find((e) => e.status === "DELIVERED")?.at

  return (
    <div className="rounded-2xl bg-success-soft px-5 py-4 text-success">
      <p>
        <Units value={order.units} /> Game Naira arrived in <span className="data">{order.username}</span>
        {deliveredAt && <> on {formatDateTime(deliveredAt)}</>}. Check your game balance.
      </p>
      <Link href={`/buy/${order.packageId}`} className={cn(buttonVariants({ size: "lg" }), "mt-4 rounded-full px-8")}>
        Buy again
      </Link>
    </div>
  )
}
