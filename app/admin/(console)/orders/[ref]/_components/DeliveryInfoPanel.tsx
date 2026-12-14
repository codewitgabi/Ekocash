import { FAIL_REASONS } from "@/lib/admin/queue-types"
import { OUTCOME_LABELS } from "@/lib/admin/refunds"
import { formatDateTime } from "@/lib/dates"
import { formatKobo, formatUnits } from "@/lib/money"
import type { AdminOrder as Order } from "@/lib/admin/ops-types"

import { DetailPanel, DetailRow, DetailRows } from "./DetailPanel"

/** Delivery (with proof), failure, refund and dispute details, whichever apply. */
export function DeliveryInfoPanel({ order }: { order: Order }) {
  const { delivery, failure, claim, refund, dispute, evidence } = order

  return (
    <DetailPanel title="Delivery">
      {delivery ? (
        <DetailRows>
          <DetailRow label="Operator">{delivery.staffName}</DetailRow>
          <DetailRow label="Delivered">{formatDateTime(delivery.at)}</DetailRow>
          <DetailRow label="Sent">
            {delivery.unitsSent === null ? (
              <span className="text-muted-foreground">Not recorded</span>
            ) : (
              <span className="data">{formatUnits(delivery.unitsSent)}</span>
            )}
          </DetailRow>
          <DetailRow label="Transaction ID">{delivery.proofRef ? <span className="data">{delivery.proofRef}</span> : null}</DetailRow>
          <DetailRow label="Screenshot">
            {delivery.proofImageId ? (
              <a href={`/admin/proofs/${delivery.proofImageId}`} target="_blank" rel="noopener" className="block w-fit">
                {/* eslint-disable-next-line @next/next/no-img-element -- private, auth-checked image; not for the image optimiser */}
                <img
                  src={`/admin/proofs/${delivery.proofImageId}`}
                  alt="Screenshot of the in-game transfer"
                  className="max-h-48 rounded-md border"
                />
              </a>
            ) : null}
          </DetailRow>
        </DetailRows>
      ) : failure ? (
        <DetailRows>
          <DetailRow label="Failed">{formatDateTime(failure.at)}</DetailRow>
          <DetailRow label="Operator">{failure.staffName}</DetailRow>
          <DetailRow label="Reason">{FAIL_REASONS.find((r) => r.value === failure.reason)?.label ?? failure.reason}</DetailRow>
          {failure.note && <DetailRow label="Note">{failure.note}</DetailRow>}
        </DetailRows>
      ) : claim ? (
        <p className="text-sm">
          {claim.staffName} has been delivering this since {formatDateTime(claim.at)}
          {order.sendFrom ? `, from ${order.sendFrom}` : ""}.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">Not delivered yet.{order.sendFrom ? ` Held on ${order.sendFrom}.` : ""}</p>
      )}

      {refund && (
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
      )}

      {dispute && (
        <div className="border-t pt-3">
          <h3 className="mb-2 text-sm font-medium">Dispute</h3>
          <DetailRows>
            <DetailRow label="Opened">
              {formatDateTime(dispute.at)} by {dispute.staffName}
            </DetailRow>
            <DetailRow label="Details">{dispute.reason}</DetailRow>
            <DetailRow label="Outcome">
              {dispute.outcome ? (
                <>
                  {OUTCOME_LABELS[dispute.outcome.result]}
                  <span className="block text-muted-foreground">
                    {dispute.outcome.note} ({dispute.outcome.staffName}, {formatDateTime(dispute.outcome.at)})
                  </span>
                </>
              ) : (
                <a href="/admin/refunds?tab=disputed" className="text-link underline-offset-4 hover:underline">
                  Open: handle it in Refunds
                </a>
              )}
            </DetailRow>
            {evidence.length > 0 && (
              <DetailRow label="Evidence">
                <ul className="flex flex-col gap-1">
                  {evidence.map((file) => (
                    <li key={file.id}>
                      <a
                        href={`/admin/evidence/${file.id}`}
                        target="_blank"
                        rel="noopener"
                        className="[overflow-wrap:anywhere] text-link underline-offset-4 hover:underline"
                      >
                        {file.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </DetailRow>
            )}
          </DetailRows>
        </div>
      )}
    </DetailPanel>
  )
}
