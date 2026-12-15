"use client"

import { ConfirmActionDialog } from "@/components/admin/ConfirmActionDialog"
import { actingOn } from "@/lib/admin/console-events"
import type { OrderActions } from "@/lib/admin/ops-types"

import { RefundButton } from "../../../_components/RefundButton"
import { RetryDeliveryButton } from "../../../_components/RetryDeliveryButton"
import { approve, dispute } from "../../../order-actions"

type Props = { orderRef: string; username: string; actions: OrderActions; refundKobo: number }

/** Approve, Retry delivery, Mark disputed and Refund, when the order's status allows them. */
export function OrderActionsBar({ orderRef, username, actions, refundKobo }: Props) {
  if (!actions.approve && !actions.refund && !actions.dispute && !actions.retryDelivery) return null

  return (
    <div className="flex flex-wrap gap-2">
      {actions.approve && (
        <ConfirmActionDialog
          trigger="Approve"
          triggerVariant="default"
          title="Approve for automatic delivery?"
          description={
            <>
              It&apos;s sent to <span className="data">{username}</span> automatically, like any paid order.
            </>
          }
          confirm="Approve"
          success="Approved. It's being delivered automatically"
          action={actingOn(orderRef, approve.bind(null, orderRef))}
        />
      )}
      {actions.retryDelivery && <RetryDeliveryButton orderRef={orderRef} username={username} />}
      {actions.dispute && (
        <ConfirmActionDialog
          trigger="Mark disputed"
          title="Mark this order disputed?"
          description="Use this when the customer says they didn't get what they paid for, or opens a chargeback."
          confirm="Mark disputed"
          success="Marked disputed"
          reason={{ label: "What is the customer disputing?" }}
          action={dispute.bind(null, orderRef)}
        />
      )}
      {actions.refund && <RefundButton orderRef={orderRef} refundKobo={refundKobo} />}
    </div>
  )
}
