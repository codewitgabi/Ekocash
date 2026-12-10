import { formatDateTime } from "@/lib/dates"
import { formatKobo, formatUnits } from "@/lib/money"
import type { AdminOrder as Order } from "@/lib/admin/ops-types"

import { DetailPanel, DetailRow, DetailRows } from "./DetailPanel"

export function OrderInfoPanel({ order }: { order: Order }) {
  return (
    <DetailPanel title="Order">
      <DetailRows>
        <DetailRow label="Package">{order.packageName}</DetailRow>
        <DetailRow label="Game Naira">
          <span className="data">{formatUnits(order.units)}</span>
        </DetailRow>
        <DetailRow label="Username">
          <span className="data text-base font-medium">{order.username}</span>
        </DetailRow>
        <DetailRow label="Price">
          <span className="data">{formatKobo(order.priceKobo)}</span>
          {order.feeKobo > 0 && <span className="text-muted-foreground"> + {formatKobo(order.feeKobo)} fee</span>}
        </DetailRow>
        <DetailRow label="Total">
          <span className="data font-medium">{formatKobo(order.totalKobo)}</span>
        </DetailRow>
        <DetailRow label="Created">{formatDateTime(order.createdAt)}</DetailRow>
      </DetailRows>
    </DetailPanel>
  )
}
