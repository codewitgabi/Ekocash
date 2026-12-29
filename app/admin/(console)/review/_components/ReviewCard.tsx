import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { refundText } from "@/lib/admin/ops-types"
import type { ReviewItem } from "@/lib/admin/review"
import { reviewLabel } from "@/lib/admin/review-reasons"
import { formatDate } from "@/lib/dates"
import { formatMoney, formatUnits } from "@/lib/money"
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/lib/order-types"
import { formatLocalPhone } from "@/lib/phone"

import { ReviewActions } from "./ReviewActions"

function waited(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / 60_000))
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  return hours < 24 ? `${hours} h ${minutes % 60} min` : `${Math.floor(hours / 24)} d`
}

/** One held order: why, who, their history, and the decision. */
export function ReviewCard({ item, now }: { item: ReviewItem; now: number }) {
  const { order, history, matches } = item
  // A payment in another currency isn't an amount of this order's: fall back to the total.
  const sameCurrency = order.payment?.currency === order.currency
  const paidKobo = order.paidKobo ?? (sameCurrency ? order.payment?.amountKobo : undefined) ?? order.totalKobo
  const blocked = matches.some((m) => m.kind === "block")

  return (
    <article aria-labelledby={`review-${order.ref}`} className="flex flex-col gap-4 rounded-lg border bg-card p-4">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id={`review-${order.ref}`} className="data font-semibold">
          <Link href={`/admin/orders/${order.ref}`} className="text-link underline-offset-4 hover:underline">
            {order.ref}
          </Link>
        </h2>
        <Badge variant="outline" className="border-warning/60 text-warning">
          {reviewLabel(order.reviewReason) ?? "Held"}
        </Badge>
        {matches.map((m) => (
          <Badge key={m.id} variant={m.kind === "block" ? "destructive" : "secondary"}>
            {m.kind === "block" ? "Blocked" : "Watched"} {m.field}
          </Badge>
        ))}
        <span className="ml-auto text-xs text-muted-foreground">Waiting {waited(now - item.heldAt)}</span>
      </header>

      <p className="text-sm">{item.detail}</p>

      <div className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <dl className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">Customer</dt>
          <dd className="[overflow-wrap:anywhere]">{order.email}</dd>
          {order.phone && <dd className="data text-muted-foreground">{formatLocalPhone(order.phone)}</dd>}
        </dl>
        <dl className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">Order</dt>
          <dd>
            <span className="data font-medium">{formatUnits(order.units)}</span> to{" "}
            <span className="data font-medium">{order.username}</span>
          </dd>
          <dd className="text-muted-foreground">
            Paid <span className="data">{formatMoney(paidKobo, order.currency)}</span>
            {paidKobo !== order.totalKobo && (
              <>
                {" "}
                of <span className="data">{formatMoney(order.totalKobo, order.currency)}</span>
              </>
            )}
            {order.payment && <> · {PAYMENT_METHOD_LABELS[order.payment.channel as PaymentMethod] ?? order.payment.channel}</>}
          </dd>
        </dl>
        <dl className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">History</dt>
          <dd>
            {history.paid} paid · {history.delivered} delivered
            {history.refunded > 0 && ` · ${history.refunded} refunded`}
            {history.failed > 0 && ` · ${history.failed} failed`}
            {history.disputed > 0 && <span className="text-destructive"> · {history.disputed} disputed</span>}
          </dd>
          <dd className="text-muted-foreground">First order {formatDate(history.firstSeen)}</dd>
        </dl>
      </div>

      <ReviewActions
        orderRef={order.ref}
        username={order.username}
        reason={order.reviewReason}
        paidKobo={paidKobo}
        totalKobo={order.totalKobo}
        currency={order.currency}
        refundText={refundText(order)}
        blocked={blocked}
        customer={{ email: order.email, phone: order.phone ? formatLocalPhone(order.phone) : null, username: order.username }}
      />
    </article>
  )
}
