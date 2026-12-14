import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { reviewLabel } from "@/lib/admin/review-reasons"
import { formatLocalPhone } from "@/lib/phone"
import type { AdminOrder as Order } from "@/lib/admin/ops-types"

import { DetailPanel, DetailRow, DetailRows } from "./DetailPanel"

/** Who placed it. The backend masks the email and leaves out the phone for operators. */
export function CustomerPanel({ order, showContact }: { order: Order; showContact: boolean }) {
  const counts = { paid: order.customer.paidOrders, total: order.customer.totalOrders }

  return (
    <DetailPanel title="Customer">
      <DetailRows>
        <DetailRow label="Email">{order.email}</DetailRow>
        {showContact && (
          <DetailRow label="Phone">{order.phone ? <span className="data">{formatLocalPhone(order.phone)}</span> : null}</DetailRow>
        )}
        <DetailRow label="Orders">
          {counts.paid} paid · {counts.total} placed
          {showContact && counts.total > 1 && (
            <>
              {" · "}
              <Link href={`/admin/orders?q=${encodeURIComponent(order.email)}`} className="text-link underline-offset-4 hover:underline">
                See all
              </Link>
            </>
          )}
        </DetailRow>
        <DetailRow label="Checks">
          {order.reviewReason ? (
            <Badge variant="secondary">{reviewLabel(order.reviewReason)}</Badge>
          ) : order.customer.firstOrder ? (
            <Badge variant="secondary">First order</Badge>
          ) : (
            <span className="text-muted-foreground">Nothing flagged</span>
          )}
        </DetailRow>
      </DetailRows>
    </DetailPanel>
  )
}
