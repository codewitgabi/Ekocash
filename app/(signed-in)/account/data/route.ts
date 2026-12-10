import { NextResponse } from "next/server"

import { exportAccount } from "@/lib/auth/profiles"
import { getSession } from "@/lib/auth/session"

/** GET /account/data: the signed-in customer's data as a JSON file (NDPA access request). */
export async function GET() {
  const session = await getSession().catch(() => null)
  if (!session) return NextResponse.json({ error: "not_signed_in" }, { status: 401 })

  const data = await exportAccount(session)
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="my-data.json"',
      "cache-control": "no-store",
    },
  })
}
