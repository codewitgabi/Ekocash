import { notFound, redirect } from "next/navigation"
import { LockIcon } from "lucide-react"

import { getMyOrder } from "@/lib/customer-orders"
import { isPastPayment } from "@/lib/order-types"
import { toPublicOrder } from "@/lib/orders"
import { requestTime } from "@/lib/server-time"
import { getSiteSettings } from "@/lib/settings"

import { CancelOrder } from "./CancelOrder"
import { OrderClosed } from "./OrderClosed"
import { OrderSummary } from "./OrderSummary"
import { PayCountdown } from "./PayCountdown"
import { PaymentChoice } from "./PaymentChoice"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Loads the order and shows the right checkout state for it. */
export async function CheckoutPanel({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: SearchParams }) {
  const [{ ref }, query] = await Promise.all([params, searchParams])
  const order = await getMyOrder(ref, `/checkout/${ref}`)
  if (!order) notFound()
  if (isPastPayment(order.status)) redirect(`/orders/${order.ref}`)

  const pub = toPublicOrder(order)
  if (order.status !== "AWAITING_PAYMENT") return <OrderClosed order={pub} />

  const [{ brandName }, serverNow] = await Promise.all([getSiteSettings(), requestTime()])

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-[2.5rem] leading-[1.05] font-normal tracking-[-0.02em] sm:text-5xl">Pay for your order</h1>
      <OrderSummary order={pub} />
      <PayCountdown endsAt={order.expiresAt} serverNow={serverNow} />
      <PaymentChoice order={pub} email={order.email} brandName={brandName} failed={query.payment === "failed" || order.lastAttemptFailed} />
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <LockIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        Payments are processed by Flutterwave. We never see your card details.
      </p>
      <CancelOrder orderRef={order.ref} />
    </div>
  )
}
