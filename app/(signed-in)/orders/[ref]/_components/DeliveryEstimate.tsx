import { CirclePauseIcon, ClockIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/** While the order is on its way: how soon it lands, or that delivery is paused for now. */
export function DeliveryEstimate({ deliveryTimeText, paused }: { deliveryTimeText: string; paused: boolean }) {
  const Icon = paused ? CirclePauseIcon : ClockIcon

  return (
    <p
      className={cn(
        "flex items-start gap-3 rounded-2xl px-5 py-4",
        paused ? "bg-warning-soft text-warning" : "bg-secondary text-secondary-foreground"
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      {paused
        ? "Delivery is paused for a moment. Your order goes through automatically once it resumes, or you're refunded."
        : `Sending automatically, ${deliveryTimeText}.`}
    </p>
  )
}
