import { notFound } from "next/navigation"

import { getMyOrder } from "@/lib/customer-orders"
import { toPublicOrder } from "@/lib/orders"
import { getSiteSettings } from "@/lib/settings"

import { OrderStatusView } from "./OrderStatusView"

/** Loads the customer's own order; the view keeps it fresh from there. */
export async function OrderStatusPanel({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params
  const [order, settings] = await Promise.all([getMyOrder(ref, `/orders/${ref}`), getSiteSettings()])
  if (!order) notFound()

  return (
    <OrderStatusView
      initial={toPublicOrder(order)}
      hours={{
        label: settings.hoursLabel,
        opensAt: settings.opensAt,
        closesAt: settings.closesAt,
        averageMinutes: settings.averageDeliveryMinutes,
      }}
      supportEmail={settings.supportEmail}
    />
  )
}
