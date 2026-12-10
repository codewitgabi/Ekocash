import { NextResponse } from "next/server"

import { fetchQueue } from "@/lib/admin/queue"

const NO_STORE = { "cache-control": "no-store" }

/** The queue screen polls this every 5 seconds; it passes the backend's snapshot through. */
export async function GET() {
  const res = await fetchQueue()
  if (res.ok) return NextResponse.json(res.data, { headers: NO_STORE })
  if (res.status === 401) return NextResponse.json({ error: "signed_out" }, { status: 401, headers: NO_STORE })
  if (res.status === 403) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: NO_STORE })
  return NextResponse.json({ error: "unavailable" }, { status: 503, headers: NO_STORE })
}
