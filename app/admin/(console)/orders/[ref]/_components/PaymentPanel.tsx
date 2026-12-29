import { formatDateTime } from "@/lib/dates"
import type { AdminOrder as Order } from "@/lib/admin/ops-types"
import { formatMoney } from "@/lib/money"
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/lib/order-types"

import { DetailPanel, DetailRow, DetailRows } from "./DetailPanel"

/** What Flutterwave confirmed, plus the raw webhook for disputes. */
export function PaymentPanel({ order }: { order: Order }) {
  const payment = order.payment
  const otherCurrency = payment !== null && payment.currency !== order.currency
  const mismatch = payment !== null && (otherCurrency || payment.amountKobo !== order.totalKobo)

  return (
    <DetailPanel title="Payment">
      {payment ? (
        <>
          <DetailRows>
            <DetailRow label="Method">{PAYMENT_METHOD_LABELS[payment.channel as PaymentMethod] ?? payment.channel}</DetailRow>
            <DetailRow label="Amount paid">
              <span className={mismatch ? "data font-medium text-warning" : "data"}>
                {formatMoney(payment.amountKobo, payment.currency)}
              </span>
              {mismatch && (
                <span className="text-warning">
                  {otherCurrency
                    ? ` · the order is in ${order.currency}, for ${formatMoney(order.totalKobo, order.currency)}`
                    : ` (total was ${formatMoney(order.totalKobo, order.currency)})`}
                </span>
              )}
            </DetailRow>
            <DetailRow label="Flutterwave ID">
              <span className="data">{payment.gatewayRef}</span>
            </DetailRow>
            <DetailRow label="Verified">{formatDateTime(payment.verifiedAt)}</DetailRow>
          </DetailRows>
          {payment.rawEvent !== null && payment.rawEvent !== undefined && (
            <details className="text-sm">
              <summary className="cursor-pointer text-link underline-offset-4 hover:underline">Raw payment event</summary>
              <pre className="mt-2 max-h-80 overflow-auto rounded-md bg-muted p-3 text-xs data">
                {JSON.stringify(payment.rawEvent, null, 2)}
              </pre>
            </details>
          )}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          {["CREATED", "AWAITING_PAYMENT"].includes(order.status) ? "Not paid yet." : "No payment recorded."}
        </p>
      )}
    </DetailPanel>
  )
}
