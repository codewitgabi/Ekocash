import Link from "next/link"

import { AttemptHistory } from "@/components/admin/AttemptHistory"
import { StatusChip } from "@/components/order/StatusChip"
import { buttonVariants } from "@/components/ui/button"
import { deliveryErrorLabel } from "@/lib/admin/delivery-types"
import { formatDateTime } from "@/lib/dates"

import type { DeliveryDetail } from "../actions"
import { ResolveDialog } from "./ResolveDialog"

/** The drawer's body: where the order stands, the decision if any, every attempt, and a way to the full order. */
export function DeliveryDetailView({ detail, onResolved }: { detail: DeliveryDetail; onResolved: () => void }) {
  const { delivery, deliveryProblem, status } = detail
  const resolution = delivery?.resolution

  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <Item label="Status">
          <StatusChip status={status} className="h-6" />
        </Item>
        <Item label="Float account">{delivery?.floatAccount ?? "—"}</Item>
        {delivery?.txRef && (
          <Item label="Transaction ref">
            <span className="data break-all">{delivery.txRef}</span>
          </Item>
        )}
        {delivery?.deliveredAt && <Item label="Delivered">{formatDateTime(delivery.deliveredAt)}</Item>}
        {deliveryProblem && <Item label="Couldn't deliver">{deliveryErrorLabel(deliveryProblem.reason) ?? deliveryProblem.reason}</Item>}
      </dl>

      {resolution && (
        <section aria-label="Decision" className="rounded-md border bg-muted/40 p-3 text-sm">
          <p className="font-medium">
            {resolution.result === "sent" ? "Marked sent" : "Marked not sent"} by {resolution.staffName}
          </p>
          <p className="text-xs text-muted-foreground">{formatDateTime(resolution.at)}</p>
          {resolution.txRef && (
            <p className="mt-1">
              Reference <span className="data">{resolution.txRef}</span>
            </p>
          )}
          {resolution.note && <p className="mt-1 text-pretty">{resolution.note}</p>}
        </section>
      )}

      {status === "DELIVERY_UNCONFIRMED" && (
        <div className="flex flex-col gap-2 rounded-md border border-warning/60 p-3 text-sm">
          <p className="text-pretty">The game didn&apos;t confirm this send. Check the float account&apos;s history, then decide.</p>
          <div>
            <ResolveDialog delivery={detail} onResolved={onResolved} />
          </div>
        </div>
      )}

      <section aria-labelledby="attempts-heading" className="flex flex-col gap-2">
        <h3 id="attempts-heading" className="text-sm font-medium">
          Attempts
        </h3>
        {delivery?.attempts.length ? (
          <AttemptHistory attempts={delivery.attempts} />
        ) : (
          <p className="text-sm text-muted-foreground">No send attempts yet.</p>
        )}
      </section>

      <Link href={`/admin/orders/${detail.ref}`} className={buttonVariants({ variant: "outline", className: "w-full" })}>
        Open the full order
      </Link>
    </div>
  )
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  )
}
