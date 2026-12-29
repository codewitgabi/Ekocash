import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { formatMoney } from "@/lib/money"
import { DELIVERY_PROBLEM_TEXT, type PublicOrder, type ReviewReason } from "@/lib/order-types"
import { cn } from "@/lib/utils"

const QUICK_CHECK = "We're doing a quick check on this order before delivering it. No action needed. We'll email you if we need anything."

const REVIEW_TEXT = {
  underpaid: (o: PublicOrder) =>
    `We received ${formatMoney(o.paidKobo ?? 0, o.currency)}, which is less than the ${formatMoney(o.totalKobo, o.currency)} total. Our team will contact you to sort it out.`,
  overpaid: (o: PublicOrder) =>
    `We received ${formatMoney(o.paidKobo ?? 0, o.currency)}, which is more than the ${formatMoney(o.totalKobo, o.currency)} total. Our team will contact you about the difference.`,
  late_payment: () => "We received your payment after the order expired. Our team will review it and contact you.",
  // Risk checks: never say which one, so they can't be worked around.
  first_large: () => QUICK_CHECK,
  velocity: () => QUICK_CHECK,
  blocklist: () => QUICK_CHECK,
  payment_not_found: () => QUICK_CHECK,
} satisfies Record<ReviewReason, (o: PublicOrder) => string>

const BANK_TIME = "Your bank or mobile money provider may take up to 10 working days to show it."

/** Refund wording, led by the reason when automatic delivery couldn't go through. */
function refundText(order: PublicOrder, refunded: boolean): string {
  const amount = formatMoney(order.paidKobo ?? order.totalKobo, order.currency)
  const problem = order.deliveryProblem
    ? `We couldn't deliver this order because ${DELIVERY_PROBLEM_TEXT[order.deliveryProblem.reason]}. `
    : ""
  if (refunded) return `${problem}We refunded ${amount} to you. ${BANK_TIME}`
  return problem
    ? `${problem}We're refunding you automatically: ${amount} is on its way back to you, and we'll email you when it's done.`
    : `A refund of ${amount} is on its way back to you. We'll email you when it's done.`
}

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
      // Only older orders end here; newer ones are refunded instead.
      return (
        <Notice text="We couldn't deliver this order. If you haven't had a refund yet, contact support with your order ref.">
          {action(`/support?ref=${encodeURIComponent(order.ref)}`, "Contact support")}
        </Notice>
      )
    case "REFUND_PENDING":
      return <Notice tone={order.deliveryProblem ? "warning" : "muted"} text={refundText(order, false)} />
    case "REFUNDED":
      return <Notice text={refundText(order, true)} />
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
