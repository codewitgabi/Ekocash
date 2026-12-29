import { CopyField } from "@/components/common/CopyField"
import { Price } from "@/components/order/Price"
import { Units } from "@/components/order/Units"
import { formatDateTime } from "@/lib/dates"
import { PAYMENT_METHOD_LABELS, type PublicOrder } from "@/lib/order-types"

/** Ref (copyable), username, units, amount paid, payment method and date. */
export function OrderDetails({ order }: { order: PublicOrder }) {
  return (
    <section aria-labelledby="details-title" className="rounded-3xl bg-muted px-6 py-5">
      <h2 id="details-title" className="sr-only">
        Order details
      </h2>
      <CopyField label="Order ref" value={order.ref} copyValue={order.ref} />
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-foreground/10 pt-4 text-sm">
        <dt className="text-muted-foreground">Username</dt>
        <dd className="text-right data [overflow-wrap:anywhere]">{order.username}</dd>
        <dt className="text-muted-foreground">Game Naira</dt>
        <dd className="text-right">
          <Units value={order.units} /> ({order.packageName})
        </dd>
        <dt className="text-muted-foreground">{order.paidKobo !== null ? "Amount paid" : "Total"}</dt>
        <dd className="text-right">
          <Price amount={order.paidKobo ?? order.totalKobo} currency={order.currency} />
        </dd>
        {order.paymentMethod && (
          <>
            <dt className="text-muted-foreground">Paid by</dt>
            <dd className="text-right">{PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}</dd>
          </>
        )}
        <dt className="text-muted-foreground">Ordered</dt>
        <dd className="text-right">{formatDateTime(order.createdAt)}</dd>
      </dl>
    </section>
  )
}
