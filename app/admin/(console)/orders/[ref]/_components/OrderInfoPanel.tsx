import { formatDateTime } from "@/lib/dates"
import { formatMoney, formatRate, formatUnits } from "@/lib/money"
import type { AdminOrder as Order } from "@/lib/admin/ops-types"

import { DetailPanel, DetailRow, DetailRows } from "./DetailPanel"

export function OrderInfoPanel({ order }: { order: Order }) {
  const money = (minor: number) => formatMoney(minor, order.currency)
  return (
    <DetailPanel title="Order">
      <DetailRows>
        <DetailRow label="Package">{order.packageName}</DetailRow>
        <DetailRow label="Game Naira">
          <span className="data">{formatUnits(order.units)}</span>
        </DetailRow>
        <DetailRow label="Username">
          <span className="text-base data font-medium">{order.username}</span>
        </DetailRow>
        <DetailRow label="Price">
          <span className="data">{money(order.priceKobo)}</span>
          {order.feeKobo > 0 && <span className="text-muted-foreground"> + {money(order.feeKobo)} fee</span>}
        </DetailRow>
        <DetailRow label="Total">
          <span className="data font-medium">{money(order.totalKobo)}</span>
        </DetailRow>
        {order.exchangeRate && (
          <DetailRow label="Exchange rate">
            <span className="data">{formatRate(order.exchangeRate)}</span>
            <span className="text-muted-foreground"> per GH₵1</span>
          </DetailRow>
        )}
        <DetailRow label="Created">{formatDateTime(order.createdAt)}</DetailRow>
      </DetailRows>
    </DetailPanel>
  )
}
