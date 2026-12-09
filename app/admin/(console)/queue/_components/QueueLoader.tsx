import { queueSnapshot } from "@/lib/admin/queue"
import { requireStaff } from "@/lib/admin/session"
import { requestTime } from "@/lib/server-time"

import { QueueBoard } from "./QueueBoard"

/** Reads the queue for this operator, then hands over to the live board. */
export async function QueueLoader() {
  const staff = await requireStaff(["admin", "operator"])
  const snapshot = queueSnapshot(staff, await requestTime())
  return <QueueBoard initial={snapshot} staffId={staff.id} />
}
