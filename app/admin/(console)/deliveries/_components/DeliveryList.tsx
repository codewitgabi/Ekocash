"use client"

import type { DeliveryRow, DeliveryTab } from "@/lib/admin/delivery-types"

import { DeliveryCards } from "./DeliveryCards"
import { DeliverySheet } from "./DeliverySheet"
import { DeliveryTable } from "./DeliveryTable"
import { useDeliveryDetail } from "./useDeliveryDetail"

/** One tab's deliveries: a table on wider screens, cards on phones, and the drawer either opens. */
export function DeliveryList({ tab, rows }: { tab: DeliveryTab; rows: DeliveryRow[] }) {
  const detail = useDeliveryDetail()
  return (
    <>
      <div className="hidden md:block">
        <DeliveryTable tab={tab} rows={rows} onOpen={detail.open} />
      </div>
      <div className="md:hidden">
        <DeliveryCards rows={rows} onOpen={detail.open} />
      </div>
      <DeliverySheet detail={detail} />
    </>
  )
}
