import { notFound } from "next/navigation"

import { findLinkedOrder, getMyOrder, toPublicOrder } from "@/lib/customer-orders"
import { getSiteSettings } from "@/lib/settings"
import { getShopStatus } from "@/lib/shop-status"

import { OrderStatusView } from "./OrderStatusView"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/**
 * Loads the customer's own order, or, with ?t= from an emailed order link,
 * the order read-only without signing in. The view keeps it fresh from there.
 */
export async function OrderStatusPanel({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: SearchParams }) {
  const [{ ref }, query] = await Promise.all([params, searchParams])
  const linkToken = typeof query.t === "string" && query.t ? query.t : null
  const [order, settings, shopStatus] = await Promise.all([
    linkToken ? findLinkedOrder(ref, linkToken) : getMyOrder(ref, `/orders/${ref}`),
    getSiteSettings(),
    getShopStatus(),
  ])
  if (!order) notFound()

  return (
    <OrderStatusView
      initial={toPublicOrder(order)}
      linkToken={linkToken}
      deliveryTimeText={settings.deliveryTimeText}
      deliveryPaused={shopStatus.delivery === "paused"}
      supportEmail={settings.supportEmail}
    />
  )
}
