"use client"

import { ConfirmActionDialog } from "@/components/admin/ConfirmActionDialog"

import { retryDelivery } from "../order-actions"

type Props = {
  orderRef: string
  username: string
  trigger?: string
  triggerVariant?: "default" | "outline"
  onDone?: () => void
}

/** Sends an order that's on hold again. */
export function RetryDeliveryButton({ orderRef, username, trigger = "Retry delivery", triggerVariant = "default", onDone }: Props) {
  return (
    <ConfirmActionDialog
      trigger={trigger}
      triggerVariant={triggerVariant}
      title="Retry this delivery?"
      description={
        <>
          <span className="data">{orderRef}</span> is sent to <span className="data">@{username}</span> again, with a fresh round of
          retries. The system checks the game first, so a send that already went through is never made twice. While delivery is paused, the
          order waits until it resumes.
        </>
      }
      confirm="Retry delivery"
      success="Retrying delivery"
      action={retryDelivery.bind(null, orderRef)}
      onDone={onDone}
    />
  )
}
