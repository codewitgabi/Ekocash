import { privateImage } from "@/lib/admin/private-image"

/** What a pop-up looked like when the game agent met it. */
export async function GET(_request: Request, { params }: RouteContext<"/admin/screenshots/popups/[id]">) {
  return privateImage(`/admin/delivery/popups/${encodeURIComponent((await params).id)}/screenshot`)
}
