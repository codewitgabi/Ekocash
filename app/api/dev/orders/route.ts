import { randomInt } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"

import { backdateTopUp } from "@/lib/admin/float"
import { blockMatches } from "@/lib/admin/blocklist"
import { normaliseOrderRef } from "@/lib/order-ref"
import type { ReviewReason } from "@/lib/order-types"
import { createOrder, findOrder, setStatus, updateOrder, type Order } from "@/lib/orders"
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
 *   POST /api/dev/orders?history=30       finished orders on each of the last 30 days, for reports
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

  const historyDays = Math.min(92, Math.max(0, Number(params.get("history")) || 0))
  if (historyDays) return NextResponse.json({ created: await backfill(historyDays) })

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

/** Finished orders spread over the last `days` days: mostly delivered, some failed or refunded. */
async function backfill(days: number): Promise<number> {
  const packages = (await getPackages()).filter((p) => p.available)
  const DAY = 24 * 60 * 60_000
  const MIN = 60_000
  const start = Date.now() - days * DAY
  // Stock bought before the first order, at ₦200 per 1,000 Game Naira.
  backdateTopUp(5_000_000, 5_000_000 * 20, start - DAY)

  let created = 0
  for (let d = days; d >= 1; d--) {
    for (let i = 0, n = randomInt(3, 13); i < n; i++) {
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
      const createdAt = Date.now() - d * DAY + randomInt(8 * 60, 21 * 60) * MIN
      const paidAt = createdAt + randomInt(1, 6) * MIN
      const doneAt = paidAt + randomInt(2, 30) * MIN
      const roll = randomInt(100)
      const staff = { staffId: "history", staffName: "Earlier staff" }
      const base = {
        createdAt,
        paidKobo: order.totalKobo,
        paymentMethod: "card" as const,
        events: [
          { status: "CREATED" as const, at: createdAt },
          { status: "PAID" as const, at: paidAt },
          { status: "QUEUED" as const, at: paidAt },
          { status: "DELIVERING" as const, at: paidAt + MIN },
        ],
      }
      if (roll < 6) {
        updateOrder(order.ref, {
          ...base,
          status: "DELIVERY_FAILED",
          events: [...base.events, { status: "DELIVERY_FAILED", at: doneAt }],
          failure: { ...staff, reason: "username_not_found", note: null, at: doneAt },
        })
      } else if (roll < 12) {
        updateOrder(order.ref, {
          ...base,
          status: "REFUNDED",
          events: [...base.events, { status: "DELIVERY_FAILED", at: doneAt }, { status: "REFUND_PENDING", at: doneAt + 30 * MIN }, { status: "REFUNDED", at: doneAt + DAY }],
          failure: { ...staff, reason: "username_not_found", note: null, at: doneAt },
          refund: { amountKobo: order.totalKobo, reason: "Wrong username", staffName: "Earlier staff", requestedAt: doneAt + 30 * MIN, gatewayRef: `RF-${randomInt(1_000_000, 9_999_999)}`, completedAt: doneAt + DAY },
        })
      } else {
        updateOrder(order.ref, {
          ...base,
          status: "DELIVERED",
          events: [...base.events, { status: "DELIVERED", at: doneAt }],
          delivery: { ...staff, proofRef: `TXN-${randomInt(10000, 99999)}`, proofImageId: null, unitsSent: order.units, at: doneAt },
        })
      }
      created++
    }
  }
  return created
}
