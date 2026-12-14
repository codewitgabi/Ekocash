"use client"

import { ConfirmActionDialog } from "@/components/admin/ConfirmActionDialog"
import { actingOn } from "@/lib/admin/console-events"
import type { OrderActions } from "@/lib/admin/ops-types"
import { formatKobo } from "@/lib/money"

import { approve, dispute, refund } from "../../../order-actions"

type Props = { orderRef: string; username: string; actions: OrderActions; refundKobo: number }

/** Approve, Refund and Mark disputed, when the order's status allows them. */
export function OrderActionsBar({ orderRef, username, actions, refundKobo }: Props) {
  if (!actions.approve && !actions.refund && !actions.dispute) return null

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
