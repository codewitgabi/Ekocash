import { NextResponse, type NextRequest } from "next/server"

import { getSession } from "@/lib/auth/session"
import { findLinkedOrder, findOwnOrder, toPublicOrder } from "@/lib/customer-orders"

const NO_STORE = { "cache-control": "no-store" }

/**
 * GET /api/orders/[ref]: the order, for the status pages to poll. The
 * signed-in owner's order, or with ?t= the order an emailed link opens.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params
  const linkToken = request.nextUrl.searchParams.get("t")
  try {
    const session = linkToken ? null : await getSession()
    const order = linkToken ? await findLinkedOrder(ref, linkToken) : session ? await findOwnOrder(session, ref) : null
    if (!order) return NextResponse.json({ error: "not_found" }, { status: 404, headers: NO_STORE })
    return NextResponse.json(toPublicOrder(order), { headers: NO_STORE })
  } catch {
    // Backend unreachable. The status page ignores non-OK responses and polls again.
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: NO_STORE })
  }
}
