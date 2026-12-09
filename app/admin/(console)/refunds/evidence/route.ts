import { NextResponse, type NextRequest } from "next/server"

import { EVIDENCE_MAX_BYTES, saveEvidence } from "@/lib/admin/evidence"
import { addEvidence, canAddEvidence } from "@/lib/admin/refunds"
import { getStaff } from "@/lib/admin/session"
import { normaliseOrderRef } from "@/lib/order-ref"
import { findOrder } from "@/lib/orders"

/**
 * POST multipart { orderRef, file, note? }: attach a dispute evidence file.
 * A route handler rather than a server action so files up to 5 MB fit.
 */
export async function POST(request: NextRequest) {
  const staff = await getStaff()
  if (!staff) return NextResponse.json({ error: "Sign in again." }, { status: 401 })
  if (staff.role !== "admin") return NextResponse.json({ error: "Only admins can add evidence." }, { status: 403 })
  // Same-site only (the staff cookie is SameSite=Strict too).
  const origin = request.headers.get("origin")
  if (origin && origin !== request.nextUrl.origin) return NextResponse.json({ error: "Not allowed." }, { status: 403 })

  const form = await request.formData().catch(() => null)
  const file = form?.get("file")
  const order = findOrder(normaliseOrderRef(String(form?.get("orderRef") ?? "")))
  if (!order || !canAddEvidence(order)) return NextResponse.json({ error: "Evidence can't be added to this order now. Reload the page." }, { status: 409 })
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a file." }, { status: 400 })

  const saved = await saveEvidence(file, order.ref)
  if (!saved.ok) {
    const error =
      saved.reason === "too_large"
        ? `That file is over ${EVIDENCE_MAX_BYTES / 1024 / 1024} MB. Use a smaller screenshot or PDF.`
        : saved.reason === "empty"
          ? "That file is empty."
          : "Use a JPG, PNG or WebP screenshot, or a PDF."
    return NextResponse.json({ error }, { status: 422 })
  }

  const name = (file.name || "evidence").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").slice(0, 100)
  const note = String(form?.get("note") ?? "").trim().slice(0, 200) || null
  const added = addEvidence(staff, order, { id: saved.id, name, type: saved.type, size: file.size, note })
  if (!added.ok) return NextResponse.json({ error: "This order already has the most files allowed." }, { status: 409 })
  return NextResponse.json({ ok: true })
}
