import { getQueue } from "@/lib/admin/queue"
import { requireStaff } from "@/lib/admin/session"

import { QueueBoard } from "./QueueBoard"

/** Reads the queue for this operator, then hands over to the live board. */
export async function QueueLoader() {
  const staff = await requireStaff(["admin", "operator"])
  const snapshot = await getQueue()
  return <QueueBoard initial={snapshot} staffId={staff.id} />
}
