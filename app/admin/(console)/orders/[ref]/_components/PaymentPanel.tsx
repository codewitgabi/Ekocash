import { formatDateTime } from "@/lib/dates"
import { formatKobo } from "@/lib/money"
import type { AdminOrder as Order } from "@/lib/admin/ops-types"

import { DetailPanel, DetailRow, DetailRows } from "./DetailPanel"

const METHOD_LABELS: Record<string, string> = { card: "Card", ussd: "USSD", bank_transfer: "Bank transfer" }

/** What Flutterwave confirmed, plus the raw webhook for disputes. */
export function PaymentPanel({ order }: { order: Order }) {
  const payment = order.payment
  const mismatch = payment && payment.amountKobo !== order.totalKobo

  return (
    <DetailPanel title="Payment">
      {payment ? (
        <>
          <DetailRows>
            <DetailRow label="Method">{METHOD_LABELS[payment.channel] ?? payment.channel}</DetailRow>
            <DetailRow label="Amount paid">
              <span className={mismatch ? "data font-medium text-warning" : "data"}>{formatKobo(payment.amountKobo)}</span>
              {mismatch && <span className="text-warning"> (total was {formatKobo(order.totalKobo)})</span>}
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
