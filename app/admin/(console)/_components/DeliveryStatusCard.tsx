import Link from "next/link"

import type { DeliveryControl } from "@/lib/admin/delivery-types"

import { DeliveryControlButton } from "./DeliveryControlButton"
import { DeliveryStateSummary } from "./DeliveryStateSummary"

/** The overview's delivery card: current state and the Pause / Resume switch. */
export function DeliveryStatusCard({ control }: { control: DeliveryControl }) {
  return (
    <section aria-labelledby="delivery-status-heading" className="flex flex-col gap-4 rounded-lg border bg-card p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="delivery-status-heading" className="text-sm font-semibold">
          Automatic delivery
        </h2>
        <Link href="/admin/deliveries" className="text-sm text-link underline-offset-4 hover:underline">
          Deliveries
        </Link>
      </div>
      <DeliveryStateSummary control={control} />
      <div className="flex flex-col sm:items-start">
        <DeliveryControlButton state={control.state} />
      </div>
    </section>
  )
}
