import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { TriangleAlertIcon } from "lucide-react"

import { CopyField } from "@/components/common/CopyField"
import { getMyOrder, toPublicOrder } from "@/lib/customer-orders"
import { formatKobo } from "@/lib/money"
import { isPastPayment } from "@/lib/order-types"
import { requestTime } from "@/lib/server-time"

import { OrderClosed } from "../../_components/OrderClosed"
import { PayCountdown } from "../../_components/PayCountdown"
import { TransferWatcher } from "./TransferWatcher"

/** Exact amount and one-time account to send it to, then wait for the bank. */
export async function TransferPanel({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params
  const order = await getMyOrder(ref, `/checkout/${ref}/transfer`)
  if (!order) notFound()
  if (isPastPayment(order.status)) redirect(`/orders/${order.ref}`)
  if (order.status !== "AWAITING_PAYMENT") return <OrderClosed order={toPublicOrder(order)} />
  if (!order.transfer) redirect(`/checkout/${order.ref}`)

  const { transfer } = order
  const serverNow = await requestTime()
  const nairaOnly = String(transfer.amountKobo / 100)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-[2.5rem] leading-[1.05] font-normal tracking-[-0.02em] sm:text-5xl">Send this exact amount</h1>
        <p className="mt-3 text-lg text-muted-foreground">Not a kobo more or less, or the payment will need a manual check.</p>
      </div>

      <section aria-label="Transfer details" className="flex flex-col gap-4 rounded-3xl bg-muted px-6 py-5">
        <CopyField label="Amount" value={formatKobo(transfer.amountKobo)} copyValue={nairaOnly} valueClassName="text-4xl sm:text-5xl" />
        <CopyField
          label="Account number"
          value={transfer.accountNumber}
          copyValue={transfer.accountNumber}
          valueClassName="text-2xl tracking-wider"
        />
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-foreground/10 pt-4 text-sm">
          <dt className="text-muted-foreground">Bank</dt>
          <dd className="text-right font-medium">{transfer.bankName}</dd>
          {transfer.accountName && (
            <>
              <dt className="text-muted-foreground">Account name</dt>
              <dd className="text-right font-medium">{transfer.accountName}</dd>
            </>
          )}
          <dt className="text-muted-foreground">Order ref</dt>
          <dd className="text-right data">{order.ref}</dd>
        </dl>
      </section>

      <PayCountdown endsAt={Math.min(transfer.expiresAt, order.expiresAt)} serverNow={serverNow} />

      <ol className="flex list-inside list-decimal flex-col gap-2 marker:font-semibold marker:text-brand">
        <li>Open your bank app.</li>
        <li>Transfer the exact amount to the account above.</li>
        <li>Come back here and tap &ldquo;I&apos;ve sent it&rdquo;.</li>
      </ol>

      <TransferWatcher order={toPublicOrder(order)} />

      <p role="note" className="flex gap-3 rounded-2xl bg-warning-soft px-5 py-4 text-sm text-warning">
        <TriangleAlertIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        Don&apos;t send a screenshot. We confirm payments directly with the bank.
      </p>

      <Link
        href={`/checkout/${order.ref}`}
        className="inline-flex h-11 items-center self-center text-sm text-link underline underline-offset-4"
      >
        Pay another way
      </Link>
    </div>
  )
}
