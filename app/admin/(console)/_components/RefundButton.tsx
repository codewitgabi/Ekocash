"use client"

import { ConfirmActionDialog } from "@/components/admin/ConfirmActionDialog"

import { refund } from "../order-actions"

/** Refunds everything the customer paid, with a written reason. `amount` is formatted in the order's currency. */
export function RefundButton({ orderRef, amount, onDone }: { orderRef: string; amount: string; onDone?: () => void }) {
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
