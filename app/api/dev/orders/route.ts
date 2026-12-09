import { randomInt } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"

import { blockMatches } from "@/lib/admin/blocklist"
import { normaliseOrderRef } from "@/lib/order-ref"
import type { ReviewReason } from "@/lib/order-types"
import { createOrder, findOrder, setStatus, type Order } from "@/lib/orders"
import { getPackages } from "@/lib/packages"

/**
 * Local development only (404 in production): stands in for the backend
 * marking orders as paid, so the delivery queue has work.
 *
 *   POST /api/dev/orders?count=3          three new paid orders
 *   POST /api/dev/orders?count=1&flag=1   one paid order held for review (random reason)
 *   POST /api/dev/orders?flag=underpaid   held for a given reason (see ReviewReason)
 * Paid orders matching the blocklist are held, as the backend will do.
 *   POST /api/dev/orders?pay=EK-ABC234    marks an existing order paid
 *   POST /api/dev/orders?refunded=EK-ABC234   Flutterwave confirms a pending refund
 */

const NAMES = ["lagosking", "ada_b", "Tunde.O", "naija_racer", "Chiamaka22", "big_femi", "Kemi_x", "ibk.drift"]

const REASONS: ReviewReason[] = ["underpaid", "overpaid", "late_payment", "first_large", "velocity"]

function markPaid(order: Order, flag: ReviewReason | null): Order {
  const amountKobo =
    flag === "underpaid" ? order.totalKobo - 50_000 : flag === "overpaid" ? order.totalKobo + 100_000 : order.totalKobo
  const gatewayRef = String(randomInt(10_000_000, 99_999_999))
  const verifiedAt = Date.now()
  const paid = setStatus(order, "PAID", {
    paidKobo: amountKobo,
    paymentMethod: "card",
    payment: {
      gatewayRef,
      channel: "card",
      amountKobo,
      verifiedAt,
      rawEvent: {
        event: "charge.completed",
        data: { id: Number(gatewayRef), tx_ref: order.ref, amount: amountKobo / 100, currency: "NGN", status: "successful", payment_type: "card" },
      },
    },
  })
  const reason = blockMatches({ email: order.email, phone: order.phone, username: order.username }).length ? "blocklist" : flag
  return reason ? setStatus(paid, "FLAGGED_FOR_REVIEW", { reviewReason: reason }) : setStatus(paid, "QUEUED")
}

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === "production") return new NextResponse(null, { status: 404 })

  const params = request.nextUrl.searchParams
  const flagParam = params.get("flag")
  const flag: ReviewReason | null =
    flagParam === "1" ? REASONS[randomInt(REASONS.length)] : REASONS.includes(flagParam as ReviewReason) ? (flagParam as ReviewReason) : null

  const refundRef = params.get("refunded")
  if (refundRef) {
    const order = findOrder(normaliseOrderRef(refundRef))
    if (!order || order.status !== "REFUND_PENDING" || !order.refund) {
      return NextResponse.json({ error: "No pending refund with that ref." }, { status: 404 })
    }
    const at = Date.now()
    setStatus(order, "REFUNDED", { refund: { ...order.refund, gatewayRef: `RF-${randomInt(1_000_000, 9_999_999)}`, completedAt: at } })
    return NextResponse.json({ refunded: order.ref })
  }

  const payRef = params.get("pay")
  if (payRef) {
    const order = findOrder(normaliseOrderRef(payRef))
    if (!order || order.status !== "AWAITING_PAYMENT") return NextResponse.json({ error: "No unpaid order with that ref." }, { status: 404 })
    return NextResponse.json({ paid: [markPaid(order, flag).ref] })
  }

  const count = Math.min(20, Math.max(1, Number(params.get("count")) || 1))
  const packages = (await getPackages()).filter((p) => p.available)
  const refs = Array.from({ length: count }, () => {
    const pkg = packages[randomInt(packages.length)]
    const order = createOrder({
      email: `customer${randomInt(1000)}@example.com`,
      phone: null,
      packageId: pkg.id,
      packageName: pkg.name,
      units: pkg.units,
      priceKobo: pkg.priceKobo,
      username: NAMES[randomInt(NAMES.length)],
    })
    return markPaid(order, flag).ref
  })
  return NextResponse.json({ paid: refs })
}
