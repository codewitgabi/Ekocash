import Link from "next/link"

import { ConfirmActionDialog } from "@/components/admin/ConfirmActionDialog"
import { StatusChip } from "@/components/order/StatusChip"
import { Badge } from "@/components/ui/badge"
import type { ReconItem, ReconKind } from "@/lib/admin/reconciliation"
import { formatDateTime } from "@/lib/dates"
import { formatKobo } from "@/lib/money"

import { resolveItemAction } from "../actions"

export const KIND_LABELS: Record<ReconKind, string> = {
  missing_here: "Paid at Flutterwave, missing here",
  amount_mismatch: "Amounts differ",
  missing_at_flutterwave: "Recorded here, not at Flutterwave",
}

const CHANNELS: Record<string, string> = { card: "Card", ussd: "USSD", bank_transfer: "Bank transfer" }

/** What the check did, and what's left for staff. */
function guidance(item: ReconItem): string {
  if (item.kind === "missing_here") {
    if (item.action === "recorded")
      return "The check recorded this payment and the order moved on. Find out why Flutterwave's webhook didn't reach us (its webhook settings and delivery logs), then resolve this."
    if (item.action === "held")
      return "The check recorded this payment and held the order in risk review. Decide it there, then resolve this."
    return "No order matches this payment. If it's ours, refund it from the Flutterwave dashboard, then resolve this."
  }
  if (item.kind === "amount_mismatch")
    return "Flutterwave and our record disagree. Check the transaction in Flutterwave, put the order right from its page, then resolve this."
  if (item.action === "held")
    return "Flutterwave doesn't show this payment, so the check held the order. Don't approve it unless Flutterwave shows the money."
  if (item.orderStatus === "DELIVERING")
    return "Flutterwave doesn't show this payment and the system is sending the order now. Follow it on the Deliveries page and check the payment in Flutterwave; if the money never came, open a dispute on the order."
  if (item.orderStatus === "DELIVERY_UNCONFIRMED")
    return "Flutterwave doesn't show this payment and the game didn't confirm the delivery. Check the payment in Flutterwave before you decide the delivery on the Deliveries page."
  if (item.orderStatus === "DELIVERY_ON_HOLD")
    return "Flutterwave doesn't show this payment and the order is on hold because its sends failed. Check the payment in Flutterwave before you retry or refund it."
  return "Flutterwave doesn't show this payment and the order had already moved on. Check it in Flutterwave; if the money never came, open a dispute on the order."
}

function money(kobo: number | null, currency: string): string {
  if (kobo === null) return "—"
  return currency === "NGN" ? formatKobo(kobo) : `${currency} ${(kobo / 100).toFixed(2)}`
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm break-words">{children}</dd>
    </div>
  )
}

/** One payment the check couldn't match, with the facts from both sides. */
export function ReconItemCard({ item }: { item: ReconItem }) {
  const headingId = `recon-${item.id}`
  const flutterwave =
    item.flutterwaveStatus === null ? (
      <span className="text-destructive">Not found</span>
    ) : (
      <>
        <span className="data">{money(item.flutterwaveKobo, item.currency)}</span>
        <span className="text-muted-foreground"> · {item.flutterwaveStatus}</span>
      </>
    )

  return (
    <article aria-labelledby={headingId} className="flex flex-col gap-4 rounded-lg border bg-card p-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h2 id={headingId} className="flex flex-wrap items-center gap-2 font-semibold">
            {item.orderRef ? (
              <Link href={`/admin/orders/${item.orderRef}`} className="data text-link underline-offset-4 hover:underline">
                {item.orderRef}
              </Link>
            ) : (
              <span>No matching order</span>
            )}
            <Badge variant={item.kind === "amount_mismatch" ? "outline" : "destructive"}>{KIND_LABELS[item.kind]}</Badge>
          </h2>
          <p className="text-xs text-muted-foreground">
            {item.foundBy === "stuck_recheck" ? "Found re-checking an order stuck waiting for payment" : "Found by the daily check"} ·{" "}
            {formatDateTime(item.foundAt)}
          </p>
        </div>
        {item.orderStatus && <StatusChip status={item.orderStatus} forStaff />}
      </header>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
        <Fact label="Flutterwave">{flutterwave}</Fact>
        <Fact label="Recorded here">
          {item.ourKobo === null ? (
            <span className="text-muted-foreground">Nothing</span>
          ) : (
            <span className="data">{formatKobo(item.ourKobo)}</span>
          )}
        </Fact>
        <Fact label="Transaction ref">
          <span className="data">{item.txRef}</span>
        </Fact>
        <Fact label="Flutterwave ID">
          <span className="data">{item.flutterwaveId ?? "—"}</span>
        </Fact>
        <Fact label="Paid">
          {item.paidAt ? formatDateTime(item.paidAt) : "—"}
          {item.channel && <span className="text-muted-foreground"> · {CHANNELS[item.channel] ?? item.channel}</span>}
        </Fact>
        <Fact label="Customer">{item.email ?? "—"}</Fact>
      </dl>

      {item.resolution ? (
        <div className="rounded-md bg-muted/60 px-3 py-2 text-sm">
          <p className="whitespace-pre-line">{item.resolution.note}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Resolved by {item.resolution.staffName} · {formatDateTime(item.resolution.at)}
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="max-w-prose text-sm text-muted-foreground">{guidance(item)}</p>
          <ConfirmActionDialog
            trigger="Mark resolved"
            title={`Resolve ${item.orderRef ?? item.txRef}`}
            description="This only closes the item. Change the order or refund the customer from the order page."
            confirm="Mark resolved"
            success="Marked resolved"
            reason={{ label: "What you found and what you did", max: 300 }}
            action={resolveItemAction.bind(null, item.id)}
          />
        </div>
      )}
    </article>
  )
}
