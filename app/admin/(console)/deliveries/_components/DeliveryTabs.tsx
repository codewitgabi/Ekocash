import { LinkTabs } from "@/components/admin/LinkTabs"
import { DELIVERY_TABS, type DeliveryTab } from "@/lib/admin/delivery-types"

import { deliveriesHref } from "./deliveries-href"

const WAITING: DeliveryTab[] = ["unconfirmed", "on_hold"]

/** Deliveries by outcome. The ones waiting for an admin stand out. */
export function DeliveryTabs({ current, counts }: { current: DeliveryTab; counts: Record<DeliveryTab, number> }) {
  return (
    <LinkTabs
      label="Delivery lists"
      tabs={DELIVERY_TABS.map(({ value, label }) => ({
        href: deliveriesHref(value),
        label,
        count: counts[value],
        active: value === current,
        urgent: WAITING.includes(value),
      }))}
    />
  )
}
