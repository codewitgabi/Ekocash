import { privateImage } from "@/lib/admin/private-image"

/** The proof screenshot of an order delivered by hand. */
export async function GET(_request: Request, { params }: RouteContext<"/admin/proofs/[id]">) {
  return privateImage(`/admin/proofs/${encodeURIComponent((await params).id)}`)
}
