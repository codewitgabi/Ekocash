import type { AdminOrder as Order } from "@/lib/admin/ops-types"
import { AttemptHistory } from "@/components/admin/AttemptHistory"
import { formatDateTime } from "@/lib/dates"
import { DELIVERY_PROBLEM_TEXT } from "@/lib/order-types"

import { DetailPanel, DetailRow, DetailRows } from "./DetailPanel"
import { DisputeInfo } from "./DisputeInfo"
import { RefundInfo } from "./RefundInfo"
import { ResolutionInfo } from "./ResolutionInfo"

/** Automatic delivery (attempts, outcome, decision), then the refund and dispute, whichever apply. */
export function DeliveryInfoPanel({ order }: { order: Order }) {
  const { delivery, deliveryProblem, refund, dispute, evidence } = order
  const attempts = delivery?.attempts ?? []

  return (
    <DetailPanel title="Delivery">
      {order.status === "DELIVERY_ON_HOLD" && (
        <p className="text-sm text-pretty text-warning">
          Every send failed, so this order is on hold. Retry it once the cause is fixed, or refund it. The customer still sees it as being
          delivered.
        </p>
      )}

      {deliveryProblem && (
        <p className="text-sm text-destructive">
          Couldn&apos;t be delivered: {DELIVERY_PROBLEM_TEXT[deliveryProblem.reason]}. The payment is refunded.
        </p>
      )}

      {delivery && (delivery.floatAccount || delivery.txRef || delivery.deliveredAt !== null) && (
        <DetailRows>
          <DetailRow label="Float account">{delivery.floatAccount}</DetailRow>
          <DetailRow label="Transaction ref">{delivery.txRef ? <span className="data">{delivery.txRef}</span> : null}</DetailRow>
          <DetailRow label="Delivered">{delivery.deliveredAt !== null ? formatDateTime(delivery.deliveredAt) : "Not yet"}</DetailRow>
        </DetailRows>
      )}

      {delivery?.resolution && <ResolutionInfo resolution={delivery.resolution} />}

      {attempts.length > 0 ? (
        <div className="border-t pt-3">
          <h3 className="mb-2 text-sm font-medium">Attempts</h3>
          <AttemptHistory orderRef={order.ref} attempts={attempts} />
        </div>
      ) : (
        !delivery?.resolution && <p className="text-sm text-muted-foreground">Not sent yet.</p>
      )}

      {refund && <RefundInfo refund={refund} currency={order.currency} />}
      {dispute && <DisputeInfo dispute={dispute} evidence={evidence} />}
    </DetailPanel>
  )
}
