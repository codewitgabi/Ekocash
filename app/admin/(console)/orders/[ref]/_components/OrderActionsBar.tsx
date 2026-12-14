"use client"

import { ConfirmActionDialog } from "@/components/admin/ConfirmActionDialog"
import { actingOn } from "@/lib/admin/console-events"
import type { OrderActions } from "@/lib/admin/ops-types"
import { formatKobo } from "@/lib/money"

import { approve, dispute, refund, requeue } from "../../../order-actions"

type Props = { orderRef: string; username: string; actions: OrderActions; refundKobo: number }

/** Approve, Requeue, Refund and Mark disputed, when the order's status allows them. */
export function OrderActionsBar({ orderRef, username, actions, refundKobo }: Props) {
  if (!actions.approve && !actions.requeue && !actions.refund && !actions.dispute) return null

  return (
    <div className="flex flex-wrap gap-2">
      {actions.approve && (
        <ConfirmActionDialog
          trigger="Approve"
          triggerVariant="default"
          title="Approve and send to the queue?"
          description={
            <>
              An operator will deliver to <span className="data">{username}</span>.
            </>
          }
          confirm="Approve"
          success="Approved. It's in the queue"
          action={actingOn(orderRef, approve.bind(null, orderRef))}
        />
      )}
      {actions.requeue && (
        <ConfirmActionDialog
          trigger="Requeue"
          title="Put back in the delivery queue?"
          description={
            <>
              An operator will deliver to <span className="data">{username}</span> again. Check the username with the customer first if that
              was the problem.
            </>
          }
          confirm="Requeue"
          success="Back in the queue"
          action={actingOn(orderRef, requeue.bind(null, orderRef))}
        />
      )}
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
      {actions.refund && (
        <ConfirmActionDialog
          trigger="Refund"
          title={`Refund ${formatKobo(refundKobo)}?`}
          description={`The full ${formatKobo(refundKobo)} goes back to the customer's original payment method through Flutterwave. This can't be undone.`}
          confirm={`Refund ${formatKobo(refundKobo)}`}
          success="Refund started"
          destructive
          reason={{ label: "Why are you refunding?" }}
          action={refund.bind(null, orderRef)}
        />
      )}
    </div>
  )
}
