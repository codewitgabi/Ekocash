import { CopyField } from "@/components/common/CopyField"
import { Price } from "@/components/order/Price"
import { Units } from "@/components/order/Units"
import { Separator } from "@/components/ui/separator"
import type { PublicOrder } from "@/lib/order-types"

/** Ref, package, username and the amounts, ending in the total to pay. */
export function OrderSummary({ order }: { order: PublicOrder }) {
  return (
    <section aria-label="Order summary" className="rounded-3xl bg-muted px-6 py-5">
      <CopyField label="Order ref" value={order.ref} copyValue={order.ref} />
      <Separator className="my-4 bg-foreground/10" />
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Package</dt>
        <dd className="text-right">
          {order.packageName} · <Units value={order.units} /> Game Naira
        </dd>
        <dt className="text-muted-foreground">Username</dt>
        <dd className="text-right data [overflow-wrap:anywhere]">{order.username}</dd>
        <dt className="text-muted-foreground">Price</dt>
        <dd className="text-right">
          <Price amount={order.priceKobo} currency={order.currency} />
        </dd>
        {order.feeKobo > 0 && (
          <>
            <dt className="text-muted-foreground">Payment fee</dt>
            <dd className="text-right">
              <Price amount={order.feeKobo} currency={order.currency} />
            </dd>
          </>
        )}
      </dl>
      <Separator className="my-4 bg-foreground/10" />
      <div className="flex items-baseline justify-between">
        <span className="font-medium">Total</span>
        <Price amount={order.totalKobo} currency={order.currency} className="text-2xl" />
      </div>
    </section>
  )
}
