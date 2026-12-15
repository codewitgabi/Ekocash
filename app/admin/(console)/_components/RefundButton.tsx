"use client"

import { ConfirmActionDialog } from "@/components/admin/ConfirmActionDialog"
import { formatKobo } from "@/lib/money"

import { refund } from "../order-actions"

/** Refunds everything the customer paid, with a written reason. */
export function RefundButton({ orderRef, refundKobo, onDone }: { orderRef: string; refundKobo: number; onDone?: () => void }) {
  const amount = formatKobo(refundKobo)
  return (
    <ConfirmActionDialog
      trigger="Refund"
      title={`Refund ${amount}?`}
      description={`The full ${amount} goes back to the customer's original payment method through Flutterwave. This can't be undone.`}
      confirm={`Refund ${amount}`}
      success="Refund started"
      destructive
      reason={{ label: "Why are you refunding?" }}
      action={refund.bind(null, orderRef)}
      onDone={onDone}
    />
  )
}
