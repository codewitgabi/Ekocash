"use client"

import { OrderTimeline } from "@/components/order/OrderTimeline"
import { useOrderStatus } from "@/hooks/useOrderStatus"
import type { OrderStatus } from "@/lib/order-status"
import type { PublicOrder } from "@/lib/order-types"

import { DeliveredExtras } from "./DeliveredExtras"
import { DeliveryEstimate } from "./DeliveryEstimate"
import { HelpFooter } from "./HelpFooter"
import { OrderDetails } from "./OrderDetails"
import { StatusHero } from "./StatusHero"
import { StatusNotice } from "./StatusNotice"

const IN_PROGRESS: OrderStatus[] = ["PAID", "QUEUED", "DELIVERING", "DELIVERY_UNCONFIRMED"]

/** The page customers keep open. Checks every 5s until the order is final. */
export function OrderStatusView({
  initial,
  deliveryTimeText,
  deliveryPaused,
  supportEmail,
  linkToken = null,
}: {
  initial: PublicOrder
  deliveryTimeText: string
  /** Read when the page loads; the banner above the header shows it too. */
  deliveryPaused: boolean
  supportEmail: string
  /** Opened from an emailed order link (read-only, no session). */
  linkToken?: string | null
}) {
  const { order } = useOrderStatus(initial, { intervalMs: 5000, linkToken })

  return (
    <div className="flex flex-col gap-8">
      <StatusHero status={order.status} />
      <StatusNotice order={order} />
      {IN_PROGRESS.includes(order.status) && <DeliveryEstimate deliveryTimeText={deliveryTimeText} paused={deliveryPaused} />}
      {order.status === "DELIVERED" && <DeliveredExtras order={order} />}

      <section aria-labelledby="timeline-title" className="rounded-3xl border px-6 py-5">
        <h2 id="timeline-title" className="mb-5 font-medium">
          Progress
        </h2>
        <OrderTimeline events={order.events} />
      </section>

      <OrderDetails order={order} />
      <HelpFooter orderRef={order.ref} supportEmail={supportEmail} />
    </div>
  )
}
