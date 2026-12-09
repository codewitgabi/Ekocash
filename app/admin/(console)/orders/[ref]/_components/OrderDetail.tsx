import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeftIcon } from "lucide-react"

import { AuditList } from "@/components/admin/AuditList"
import { StatusChip } from "@/components/order/StatusChip"
import { auditForOrder } from "@/lib/admin/audit"
import { startOfLagosDay } from "@/lib/admin/overview"
import { orderActions, refundAmount } from "@/lib/admin/order-actions"
import { canSeeOrder } from "@/lib/admin/orders"
import { requireStaff } from "@/lib/admin/session"
import { STATUS_META } from "@/lib/order-status"
import { formatDateTime } from "@/lib/dates"
import { normaliseOrderRef } from "@/lib/order-ref"
import { findOrder } from "@/lib/orders"
import { requestTime } from "@/lib/server-time"

import { CustomerPanel } from "./CustomerPanel"
import { DeliveryInfoPanel } from "./DeliveryInfoPanel"
import { DetailPanel } from "./DetailPanel"
import { NotesPanel } from "./NotesPanel"
import { OrderActionsBar } from "./OrderActionsBar"
import { OrderInfoPanel } from "./OrderInfoPanel"
import { PaymentPanel } from "./PaymentPanel"

/** Everything about one order, with the actions its status allows. */
export async function OrderDetail({ params }: { params: Promise<{ ref: string }> }) {
  const staff = await requireStaff(["admin", "operator"])
  const order = findOrder(normaliseOrderRef((await params).ref))
  if (!order || !canSeeOrder(staff, order)) notFound()

  const now = await requestTime()
  const admin = staff.role === "admin"
  const actions = orderActions(staff, order)
  const audit = auditForOrder(order.ref)

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <Link href="/admin/orders" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeftIcon aria-hidden="true" className="size-4" />
        Orders
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="data text-xl font-semibold tracking-tight">{order.ref}</h1>
          <StatusChip status={order.status} />
        </div>
        <OrderActionsBar
          orderRef={order.ref}
          username={order.username}
          actions={actions}
          refundKobo={refundAmount(order)}
        />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <CustomerPanel order={order} showContact={admin} />
        <OrderInfoPanel order={order} />
        <PaymentPanel order={order} />
        <DeliveryInfoPanel order={order} />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <DetailPanel title="Status history">
          <ol className="flex flex-col gap-2 text-sm">
            {order.events.map((event, i) => (
              <li key={`${event.status}-${event.at}-${i}`} className="flex items-baseline gap-3">
                <time dateTime={new Date(event.at).toISOString()} className="data w-40 shrink-0 text-xs text-muted-foreground">
                  {formatDateTime(event.at)}
                </time>
                <span>
                  {STATUS_META[event.status].label} <span className="data text-xs text-muted-foreground">{event.status}</span>
                </span>
              </li>
            ))}
          </ol>
        </DetailPanel>

        <DetailPanel title="Audit log">
          {audit.length > 0 ? (
            <AuditList entries={audit} since={startOfLagosDay(now)} linkOrders={false} />
          ) : (
            <p className="text-sm text-muted-foreground">No staff actions yet.</p>
          )}
        </DetailPanel>
      </div>

      <NotesPanel orderRef={order.ref} notes={order.notes} canAdd={actions.note} />
    </div>
  )
}
