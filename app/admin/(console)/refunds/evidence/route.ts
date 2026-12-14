import { NextResponse, type NextRequest } from "next/server"

import { addEvidence, EVIDENCE_MAX_BYTES } from "@/lib/admin/refunds"
import { getStaff } from "@/lib/admin/session"
import { normaliseOrderRef } from "@/lib/order-ref"

const MESSAGES = {
  not_allowed: "Evidence can't be added to this order now. Reload the page.",
  too_many_files: "This order already has the most files allowed.",
  too_large: `That file is over ${EVIDENCE_MAX_BYTES / 1024 / 1024} MB. Use a smaller screenshot or PDF.`,
  wrong_type: "Use a JPG, PNG or WebP screenshot, or a PDF.",
  invalid: "Keep the note under 200 characters.",
  unavailable: "The upload didn't go through. Try again in a minute.",
} as const

/**
 * POST multipart { orderRef, file, note? }: attach a dispute evidence file.
 * A route handler rather than a server action so files up to 5 MB fit; the
 * backend checks the type, size, count and that the order has a dispute.
 */
export async function POST(request: NextRequest) {
  const staff = await getStaff().catch(() => null)
  if (!staff) return NextResponse.json({ error: "Sign in again." }, { status: 401 })
  if (staff.role !== "admin") return NextResponse.json({ error: "Only admins can add evidence." }, { status: 403 })
  // Same-site only (the staff cookie is SameSite=Strict too).
  const origin = request.headers.get("origin")
  if (origin && origin !== request.nextUrl.origin) return NextResponse.json({ error: "Not allowed." }, { status: 403 })

  const form = await request.formData().catch(() => null)
  const file = form?.get("file")
  const ref = normaliseOrderRef(String(form?.get("orderRef") ?? ""))
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Choose a file." }, { status: 400 })
  if (file.size > EVIDENCE_MAX_BYTES) return NextResponse.json({ error: MESSAGES.too_large }, { status: 413 })

  const name = (file.name || "evidence").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").slice(0, 100)
  const note =
    String(form?.get("note") ?? "")
      .trim()
      .slice(0, 200) || null
  const result = await addEvidence(ref, new File([file], name, { type: file.type }), note)
  if (!result.ok) return NextResponse.json({ error: MESSAGES[result.reason] }, { status: result.reason === "unavailable" ? 503 : 409 })
  return NextResponse.json({ ok: true })
}
