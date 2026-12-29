"use client"

import { ConfirmActionDialog } from "@/components/admin/ConfirmActionDialog"
import { actingOn } from "@/lib/admin/console-events"
import { formatMoney, type Currency } from "@/lib/money"
import type { ReviewReason } from "@/lib/order-types"

import { approve, refund } from "../../order-actions"
import { WatchBlockDialog } from "./WatchBlockDialog"

type Props = {
  orderRef: string
  username: string
  reason: ReviewReason | null
  paidKobo: number
  totalKobo: number
  currency: Currency
  /** What rejecting refunds, formatted in the order's currency. */
  refundText: string
  blocked: boolean
  customer: { email: string; phone: string | null; username: string }
}

/** What approving means for this order, so the admin decides with the money in view. */
function approveNote({ reason, paidKobo, totalKobo, currency, blocked }: Props): string {
  if (blocked) return "This customer is on the blocklist. Approve only if you've checked it's a mistake."
  if (reason === "underpaid")
    return `They paid ${formatMoney(totalKobo - paidKobo, currency)} less than the total. Approving delivers the full order anyway.`
  if (reason === "overpaid")
    return `They paid ${formatMoney(paidKobo - totalKobo, currency)} extra. Approving delivers the order; return the extra separately.`
  return "It's delivered automatically like any paid order."
}

export function ReviewActions(props: Props) {
  const { orderRef, username, refundText, customer } = props
  return (
    <div className="flex flex-wrap gap-2 border-t pt-4">
      <ConfirmActionDialog
        trigger="Approve"
        triggerVariant="default"
        title={`Approve and deliver automatically to ${username}?`}
        description={approveNote(props)}
        confirm="Approve"
        success="Approved. It's being delivered automatically"
        action={actingOn(orderRef, approve.bind(null, orderRef))}
      />
      <ConfirmActionDialog
        trigger="Reject and refund"
        title={`Reject and refund ${refundText}?`}
        description={`Nothing is delivered. The ${refundText} paid goes back to the customer through Flutterwave. This can't be undone.`}
        confirm={`Refund ${refundText}`}
        success="Rejected. Refund started"
        destructive
        triggerVariant="outline"
        reason={{ label: "Why are you rejecting it?" }}
        action={refund.bind(null, orderRef)}
      />
      <WatchBlockDialog orderRef={orderRef} customer={customer} />
    </div>
  )
}
