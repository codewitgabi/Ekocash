import { ConfirmActionDialog } from "@/components/admin/ConfirmActionDialog"
import { PAUSE_REASON_MAX, RESUME_REASON_MIN, type DeliveryState } from "@/lib/admin/delivery-types"

import { pauseAutoDelivery, resumeAutoDelivery } from "../actions"

/** Pause while delivery runs, Resume while it's paused. Both ask for confirmation. */
export function DeliveryControlButton({ state }: { state: DeliveryState }) {
  if (state === "running") {
    return (
      <ConfirmActionDialog
        trigger="Pause delivery"
        title="Pause automatic delivery?"
        description="Nothing more is sent until someone resumes it. Customers can still order and pay; their orders are delivered when it resumes, or refunded."
        confirm="Pause delivery"
        success="Delivery paused"
        destructive
        triggerVariant="outline"
        reason={{ label: "Reason (optional)", max: PAUSE_REASON_MAX }}
        action={pauseAutoDelivery}
      />
    )
  }
  return (
    <ConfirmActionDialog
      trigger="Resume delivery"
      triggerVariant="default"
      title="Resume automatic delivery?"
      description="Waiting orders start sending straight away. Check that whatever caused the pause is fixed first."
      confirm="Resume delivery"
      success="Delivery resumed"
      reason={{ label: "Why is it safe to resume?", min: RESUME_REASON_MIN, max: PAUSE_REASON_MAX }}
      action={resumeAutoDelivery}
    />
  )
}
