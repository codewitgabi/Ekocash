import { InboxIcon } from "lucide-react"

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import type { DeliveryTab } from "@/lib/admin/delivery-types"

const TEXT: Record<DeliveryTab, { title: string; description: string }> = {
  unconfirmed: { title: "Nothing to decide", description: "Sends the game didn't confirm show up here for you to check." },
  on_hold: { title: "Nothing on hold", description: "Orders whose every send failed wait here for you to retry or refund them." },
  failed: { title: "No failed deliveries", description: "Orders that were refunded because they couldn't be delivered show up here." },
  delivered: { title: "Nothing delivered yet", description: "Orders show up here once the game confirms the send." },
}

export function DeliveriesEmpty({ tab }: { tab: DeliveryTab }) {
  return (
    <Empty className="rounded-lg border py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <InboxIcon />
        </EmptyMedia>
        <EmptyTitle>{TEXT[tab].title}</EmptyTitle>
        <EmptyDescription>{TEXT[tab].description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
