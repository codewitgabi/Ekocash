import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { formatKobo } from "@/lib/money"
import type { PublicOrder, ReviewReason } from "@/lib/order-types"
import { cn } from "@/lib/utils"

const QUICK_CHECK = "We're doing a quick check on this order before delivering it. No action needed. We'll email you if we need anything."

const REVIEW_TEXT = {
  underpaid: (o: PublicOrder) =>
    `We received ${formatKobo(o.paidKobo ?? 0)}, which is less than the ${formatKobo(o.totalKobo)} total. Our team will contact you to sort it out.`,
  overpaid: (o: PublicOrder) =>
    `We received ${formatKobo(o.paidKobo ?? 0)}, which is more than the ${formatKobo(o.totalKobo)} total. Our team will contact you about the difference.`,
  late_payment: () => "We received your payment after the order expired. Our team will review it and contact you.",
  // Risk checks: never say which one, so they can't be worked around.
  first_large: () => QUICK_CHECK,
  velocity: () => QUICK_CHECK,
  blocklist: () => QUICK_CHECK,
  payment_not_found: () => QUICK_CHECK,
} satisfies Record<ReviewReason, (o: PublicOrder) => string>

/** What the customer should know (or do) for states off the happy path. */
export function StatusNotice({ order }: { order: PublicOrder }) {
  const action = (href: string, label: string) => (
    <Link href={href} className={cn(buttonVariants({ size: "lg" }), "mt-4 rounded-full px-8")}>
      {label}
    </Link>
  )

  switch (order.status) {
    case "CREATED":
    case "AWAITING_PAYMENT":
      return <Notice text="This order hasn't been paid yet.">{action(`/checkout/${order.ref}`, "Go to payment")}</Notice>
    case "EXPIRED":
    case "PAYMENT_FAILED":
      return (
        <Notice text="This order wasn't paid, so it's closed. Nothing was delivered.">
          {action(`/buy/${order.packageId}`, "Start again")}
        </Notice>
      )
    case "FLAGGED_FOR_REVIEW":
      return (
        <Notice
          tone="warning"
          text={order.reviewReason ? REVIEW_TEXT[order.reviewReason](order) : "We're doing a quick check on this order. No action needed."}
        />
      )
    case "DELIVERY_FAILED":
      return (
        <Notice
          tone="destructive"
          text="We couldn't deliver this order. Our team will contact you, either to try again or to refund you."
        />
      )
    case "REFUND_PENDING":
      return (
        <Notice
          text={`A refund of ${formatKobo(order.paidKobo ?? order.totalKobo)} is on its way back to you. We'll email you when it's done.`}
        />
      )
    case "REFUNDED":
      return <Notice text={`We refunded ${formatKobo(order.paidKobo ?? order.totalKobo)} to you.`} />
    case "DISPUTED":
      return (
        <Notice
          tone="warning"
          text="This order is being reviewed. We'll be in touch by email. If you have questions, contact support with your order ref."
        />
      )
    default:
      return null
  }
}

function Notice({
  text,
  tone = "muted",
  children,
}: {
  text: string
  tone?: "muted" | "warning" | "destructive"
  children?: React.ReactNode
}) {
  const tones = { muted: "bg-muted", warning: "bg-warning-soft text-warning", destructive: "bg-destructive/10 text-destructive" }
  return (
    <div className={cn("rounded-2xl px-5 py-4", tones[tone])}>
      <p>{text}</p>
      {children}
    </div>
  )
}
