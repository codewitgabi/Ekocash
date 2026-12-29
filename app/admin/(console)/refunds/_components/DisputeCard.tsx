import Link from "next/link"
import { FileTextIcon, ImageIcon } from "lucide-react"

import { refundText, type AdminOrder as Order } from "@/lib/admin/ops-types"
import { EVIDENCE_MAX_FILES } from "@/lib/admin/refunds"
import { formatDateTime } from "@/lib/dates"
import { formatUnits } from "@/lib/money"
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/lib/order-types"

import { EvidenceUploader } from "./EvidenceUploader"
import { ResolveDisputeDialog } from "./ResolveDisputeDialog"

function size(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** One open dispute: what the customer says, the payment and delivery records, and the decision. */
export function DisputeCard({ order }: { order: Order }) {
  const { dispute, delivery, payment, evidence } = order
  if (!dispute) return null
  const deliveredAt = delivery?.deliveredAt ?? null
  const resolution = delivery?.resolution ?? null
  const txRef = delivery?.txRef ?? resolution?.txRef ?? null
  const proofImageId = resolution?.proofImageId ?? null

  return (
    <article aria-labelledby={`dispute-${order.ref}`} className="flex flex-col gap-4 rounded-lg border bg-card p-4">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={`dispute-${order.ref}`} className="data font-semibold">
          <Link href={`/admin/orders/${order.ref}`} className="text-link underline-offset-4 hover:underline">
            {order.ref}
          </Link>
        </h2>
        <span className="text-xs text-muted-foreground">
          Opened {formatDateTime(dispute.at)} by {dispute.staffName}
        </span>
      </header>

      <p className="text-sm">
        <span className="text-muted-foreground">Customer says: </span>
        {dispute.reason}
      </p>

      <div className="grid gap-4 text-sm sm:grid-cols-3">
        <dl className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">Customer</dt>
          <dd className="[overflow-wrap:anywhere]">{order.email}</dd>
          <dd className="text-muted-foreground">
            {formatUnits(order.units)} to <span className="data text-foreground">{order.username}</span>
          </dd>
        </dl>
        <dl className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">Payment</dt>
          <dd className="data">{refundText(order)}</dd>
          {payment && (
            <dd className="text-muted-foreground">
              {PAYMENT_METHOD_LABELS[payment.channel as PaymentMethod] ?? payment.channel} ·{" "}
              <span className="data">{payment.gatewayRef}</span>
            </dd>
          )}
        </dl>
        <dl className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">Delivery</dt>
          {deliveredAt !== null ? (
            <>
              <dd>
                {formatDateTime(deliveredAt)}
                {resolution?.result === "sent" ? ` by ${resolution.staffName}` : ", automatically"}
              </dd>
              <dd className="text-muted-foreground">
                {txRef && (
                  <>
                    Transaction <span className="data text-foreground">{txRef}</span>
                  </>
                )}
                {txRef && proofImageId && " · "}
                {proofImageId && (
                  <a
                    href={`/admin/proofs/${proofImageId}`}
                    target="_blank"
                    rel="noopener"
                    className="text-link underline-offset-4 hover:underline"
                  >
                    Screenshot
                  </a>
                )}
              </dd>
            </>
          ) : (
            <dd className="text-muted-foreground">Not delivered</dd>
          )}
        </dl>
      </div>

      <section aria-label="Evidence" className="flex flex-col gap-2 border-t pt-3">
        <h3 className="text-sm font-medium">
          Evidence{" "}
          <span className="font-normal text-muted-foreground">
            ({evidence.length} of {EVIDENCE_MAX_FILES})
          </span>
        </h3>
        {evidence.length > 0 ? (
          <ul className="flex flex-col gap-1.5 text-sm">
            {evidence.map((file) => (
              <li key={file.id} className="flex flex-wrap items-baseline gap-x-2">
                {file.type === "application/pdf" ? (
                  <FileTextIcon aria-hidden="true" className="size-4 shrink-0 self-center text-muted-foreground" />
                ) : (
                  <ImageIcon aria-hidden="true" className="size-4 shrink-0 self-center text-muted-foreground" />
                )}
                <a
                  href={`/admin/evidence/${file.id}`}
                  target="_blank"
                  rel="noopener"
                  className="[overflow-wrap:anywhere] text-link underline-offset-4 hover:underline"
                >
                  {file.name}
                </a>
                <span className="text-xs text-muted-foreground">
                  {size(file.size)} · {file.staffName}, {formatDateTime(file.at)}
                </span>
                {file.note && <span className="basis-full pl-6 text-muted-foreground">{file.note}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Nothing yet. Add the customer&apos;s messages, the in-game transfer, or the bank&apos;s chargeback notice.
          </p>
        )}
        {evidence.length < EVIDENCE_MAX_FILES && <EvidenceUploader orderRef={order.ref} />}
      </section>

      <div className="flex flex-wrap gap-2 border-t pt-3">
        <ResolveDisputeDialog orderRef={order.ref} delivered={deliveredAt !== null} refundText={refundText(order)} />
      </div>
    </article>
  )
}
