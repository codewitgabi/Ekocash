import { NextResponse, type NextRequest } from "next/server";

import { getSession } from "@/lib/auth/session";
import { findOwnOrder } from "@/lib/customer-orders";
import { toPublicOrder } from "@/lib/orders";

const NO_STORE = { "cache-control": "no-store" };

/** GET /api/orders/[ref]: the signed-in owner's order, for the status pages to poll. */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ ref: string }> },
) {
  const [{ ref }, session] = await Promise.all([
    params,
    getSession().catch(() => undefined),
  ]);
  // The account service didn't answer: let the page keep polling.
  if (session === undefined)
    return NextResponse.json(
      { error: "unavailable" },
      { status: 503, headers: NO_STORE },
    );
  const order = session ? await findOwnOrder(ref, session.email) : null;

  if (!order)
    return NextResponse.json(
      { error: "not_found" },
      { status: 404, headers: NO_STORE },
    );
  return NextResponse.json(toPublicOrder(order), { headers: NO_STORE });
}
