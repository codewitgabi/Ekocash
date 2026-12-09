import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { customerOrderCounts, maskEmail } from "@/lib/admin/orders"
import { formatLocalPhone } from "@/lib/phone"
import type { Order } from "@/lib/orders"

import { DetailPanel, DetailRow, DetailRows } from "./DetailPanel"

const REVIEW_LABELS: Record<string, string> = {
  underpaid: "Paid less than the total",
  overpaid: "Paid more than the total",
  late_payment: "Paid after the order expired",
}

/** Who placed it. Operators see a masked email and no phone number. */
export function CustomerPanel({ order, showContact }: { order: Order; showContact: boolean }) {
  const counts = customerOrderCounts(order.email)

  return (
    <DetailPanel title="Customer">
      <DetailRows>
        <DetailRow label="Email">{showContact ? order.email : maskEmail(order.email)}</DetailRow>
        {showContact && <DetailRow label="Phone">{order.phone ? <span className="data">{formatLocalPhone(order.phone)}</span> : null}</DetailRow>}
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
            <Badge variant="secondary">{REVIEW_LABELS[order.reviewReason] ?? order.reviewReason}</Badge>
          ) : counts.paid <= 1 ? (
            <Badge variant="secondary">First order</Badge>
          ) : (
            <span className="text-muted-foreground">Nothing flagged</span>
          )}
        </DetailRow>
      </DetailRows>
    </DetailPanel>
  )
}
