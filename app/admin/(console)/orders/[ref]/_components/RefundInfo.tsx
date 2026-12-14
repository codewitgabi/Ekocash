import type { AdminOrder } from "@/lib/admin/ops-types"
import { formatDateTime } from "@/lib/dates"
import { formatKobo } from "@/lib/money"

import { DetailRow, DetailRows } from "./DetailPanel"

/** The order's refund: amount, who started it and where it stands with Flutterwave. */
export function RefundInfo({ refund }: { refund: NonNullable<AdminOrder["refund"]> }) {
  return (
    <div className="border-t pt-3">
      <h3 className="mb-2 text-sm font-medium">Refund</h3>
      <DetailRows>
        <DetailRow label="Amount">
          <span className="data">{formatKobo(refund.amountKobo)}</span>
        </DetailRow>
        <DetailRow label="Started">
          {formatDateTime(refund.requestedAt)} by {refund.staffName}
        </DetailRow>
        <DetailRow label="Reason">{refund.reason}</DetailRow>
        <DetailRow label="Status">
          {refund.completedAt ? (
            `Refunded ${formatDateTime(refund.completedAt)}`
          ) : refund.error ? (
            <span className="text-destructive">
              Flutterwave refused it: {refund.error}. Refund by hand in the Flutterwave dashboard, then record it in Refunds.
            </span>
          ) : (
            "Waiting for Flutterwave"
          )}
        </DetailRow>
        {refund.gatewayRef && (
          <DetailRow label="Refund ID">
            <span className="data">{refund.gatewayRef}</span>
          </DetailRow>
        )}
      </DetailRows>
    </div>
  )
}
