import { randomInt } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"

import { normaliseOrderRef } from "@/lib/order-ref"
import { createOrder, findOrder, setStatus, type Order } from "@/lib/orders"
import { getPackages } from "@/lib/packages"

/**
 * Local development only (404 in production): stands in for the backend
 * marking orders as paid, so the delivery queue has work.
 *
 *   POST /api/dev/orders?count=3          three new paid orders
 *   POST /api/dev/orders?count=1&flag=1   one paid order held for review
 *   POST /api/dev/orders?pay=EK-ABC234    marks an existing order paid
 */

const NAMES = ["lagosking", "ada_b", "Tunde.O", "naija_racer", "Chiamaka22", "big_femi", "Kemi_x", "ibk.drift"]

function markPaid(order: Order, flag: boolean): Order {
  const gatewayRef = String(randomInt(10_000_000, 99_999_999))
  const verifiedAt = Date.now()
  const paid = setStatus(order, "PAID", {
    paidKobo: order.totalKobo,
    paymentMethod: "card",
    payment: {
      gatewayRef,
      channel: "card",
      amountKobo: order.totalKobo,
      verifiedAt,
      rawEvent: {
        event: "charge.completed",
        data: { id: Number(gatewayRef), tx_ref: order.ref, amount: order.totalKobo / 100, currency: "NGN", status: "successful", payment_type: "card" },
      },
    },
  })
  return flag ? setStatus(paid, "FLAGGED_FOR_REVIEW", { reviewReason: "late_payment" }) : setStatus(paid, "QUEUED")
}

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === "production") return new NextResponse(null, { status: 404 })

  const params = request.nextUrl.searchParams
  const flag = params.get("flag") === "1"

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
