import { NextResponse } from "next/server"

import { getProfile } from "@/lib/auth/profiles"
import { getSession } from "@/lib/auth/session"
import { ordersFor, toPublicOrder } from "@/lib/orders"

/** GET /account/data: the signed-in customer's data as a JSON file (NDPA access request). */
export async function GET() {
  const session = await getSession()
  const profile = session ? getProfile(session.email) : null
  if (!session || !profile) return NextResponse.json({ error: "not_signed_in" }, { status: 401 })

  const orders = ordersFor(session.email)
  const data = {
    exportedAt: new Date().toISOString(),
    profile: {
      email: profile.email,
      phone: profile.phone,
      confirmedAdultAt: new Date(profile.confirmedAdultAt).toISOString(),
      acceptedTermsAt: new Date(profile.acceptedTermsAt).toISOString(),
      marketingOptIn: profile.marketingOptIn,
      deletionRequestedAt: profile.deletionRequestedAt ? new Date(profile.deletionRequestedAt).toISOString() : null,
    },
    savedUsernames: profile.usernames.map(({ id, username, label }) => ({
      username,
      label,
      isDefault: id === profile.defaultUsernameId,
    })),
    orders: orders.map((o) => ({ ...toPublicOrder(o), phone: o.phone })),
  }

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="my-data.json"',
      "cache-control": "no-store",
    },
  })
}
