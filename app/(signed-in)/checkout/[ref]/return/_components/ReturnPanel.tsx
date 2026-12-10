import { notFound, redirect } from "next/navigation"

import { getMyOrder, toPublicOrder } from "@/lib/customer-orders"
import { isPastPayment } from "@/lib/order-types"

import { ReturnWatcher } from "./ReturnWatcher"

/** Already settled? Go straight on. Otherwise keep checking in the browser. */
export async function ReturnPanel({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params
  const order = await getMyOrder(ref, `/checkout/${ref}/return`)
  if (!order) notFound()
  if (isPastPayment(order.status)) redirect(`/orders/${order.ref}`)

  return <ReturnWatcher order={toPublicOrder(order)} />
}
