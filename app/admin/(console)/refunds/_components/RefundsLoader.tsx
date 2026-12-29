import Link from "next/link"
import { CircleCheckIcon } from "lucide-react"

import { PageHeader } from "@/components/admin/PageHeader"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getRefunds } from "@/lib/admin/refunds"
import { requireStaff } from "@/lib/admin/session"
import { formatDateTime } from "@/lib/dates"
import { formatMoney } from "@/lib/money"
import { requestTime } from "@/lib/server-time"

import { DisputeCard } from "./DisputeCard"
import { RecordRefundDialog } from "./RecordRefundDialog"
import { RefundTabs } from "./RefundTabs"
import { parseRefundTab } from "./tabs"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function waited(ms: number): string {
  const hours = Math.floor(ms / 3_600_000)
  if (hours < 1) return `${Math.max(1, Math.floor(ms / 60_000))} min`
  return hours < 48 ? `${hours} h` : `${Math.floor(hours / 24)} days`
}

const OrderLink = ({ refCode }: { refCode: string }) => (
  <Link href={`/admin/orders/${refCode}`} className="data font-medium text-link underline-offset-4 hover:underline">
    {refCode}
  </Link>
)

function Nothing({ title, text }: { title: string; text: string }) {
  return (
    <Empty className="rounded-lg border py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CircleCheckIcon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{text}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

/** Refunds waiting on Flutterwave, refunds done, and open disputes. Admins only. */
export async function RefundsLoader({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff(["admin"])
  const now = await requestTime()
  // All three tabs at once, so switching tabs is instant.
  const [pendingTab, refundedTab, disputedTab] = await Promise.all([getRefunds("pending"), getRefunds("refunded"), getRefunds("disputed")])
  const [pending, refunded, disputed] = [pendingTab.orders, refundedTab.orders, disputedTab.orders]
  const initial = parseRefundTab((await searchParams).tab, disputed.length ? "disputed" : "pending")

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <PageHeader
        title="Refunds and disputes"
        description="Refunds are sent through Flutterwave to the card or account that paid. Start one from an order, or by closing a dispute here."
      />
      <RefundTabs
        initial={initial}
        counts={{ pending: pending.length, refunded: refunded.length, disputed: disputed.length }}
        panels={{
          pending: pending.length ? (
            <div className="overflow-x-auto rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Started</TableHead>
                    <TableHead>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pending.map((o) => (
                    <TableRow key={o.ref} className="[&>td]:align-top">
                      <TableCell>
                        <OrderLink refCode={o.ref} />
                      </TableCell>
                      <TableCell className="max-w-56 truncate">{o.email}</TableCell>
                      <TableCell className="text-right data">{formatMoney(o.refund?.amountKobo ?? 0, o.currency)}</TableCell>
                      <TableCell className="max-w-80 min-w-48 whitespace-normal text-muted-foreground">
                        {o.refund?.reason}
                        {o.refund?.error && (
                          <span className="mt-1 block text-destructive">
                            Flutterwave refused it: {o.refund.error}. Refund by hand in the Flutterwave dashboard, then record it.
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {o.refund && formatDateTime(o.refund.requestedAt)}
                        <span className="block text-xs">
                          by {o.refund?.staffName} · waiting {waited(now - (o.refund?.requestedAt ?? now))}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <RecordRefundDialog orderRef={o.ref} amount={formatMoney(o.refund?.amountKobo ?? 0, o.currency)} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <Nothing title="No refunds waiting" text="Refunds you start appear here until Flutterwave confirms them." />
          ),
          refunded: refunded.length ? (
            <div className="overflow-x-auto rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Refunded</TableHead>
                    <TableHead>Flutterwave refund ID</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {refunded.map((o) => (
                    <TableRow key={o.ref} className="[&>td]:align-top">
                      <TableCell>
                        <OrderLink refCode={o.ref} />
                      </TableCell>
                      <TableCell className="max-w-56 truncate">{o.email}</TableCell>
                      <TableCell className="text-right data">{formatMoney(o.refund?.amountKobo ?? 0, o.currency)}</TableCell>
                      <TableCell className="max-w-80 min-w-48 whitespace-normal text-muted-foreground">{o.refund?.reason}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {o.refund?.completedAt ? formatDateTime(o.refund.completedAt) : "—"}
                      </TableCell>
                      <TableCell className="data">
                        {o.refund?.gatewayRef ?? (
                          <span className="text-muted-foreground">
                            {o.dispute?.outcome?.result === "chargeback_lost" ? "Chargeback" : "—"}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <Nothing title="No refunds yet" text="Finished refunds and lost chargebacks are listed here." />
          ),
          disputed: disputed.length ? (
            <ul className="flex flex-col gap-3">
              {disputed.map((o) => (
                <li key={o.ref}>
                  <DisputeCard order={o} />
                </li>
              ))}
            </ul>
          ) : (
            <Nothing
              title="No open disputes"
              text="Mark an order disputed from its page when a customer says they didn't get it, or a chargeback arrives."
            />
          ),
        }}
      />
    </div>
  )
}
