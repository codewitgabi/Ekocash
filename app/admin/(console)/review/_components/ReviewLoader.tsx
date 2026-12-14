import { ShieldCheckIcon } from "lucide-react"

import { PageHeader } from "@/components/admin/PageHeader"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { getReviewQueue } from "@/lib/admin/review"
import { requireStaff } from "@/lib/admin/session"
import { requestTime } from "@/lib/server-time"

import { ReviewCard } from "./ReviewCard"

/** Orders held for a check, longest waiting first. Admins only. */
export async function ReviewLoader() {
  await requireStaff(["admin"])
  const now = await requestTime()
  const items = await getReviewQueue()

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <PageHeader
        title="Risk review"
        description={
          items.length
            ? `${items.length} held, longest waiting first. Customers are told it's a quick check, never why.`
            : "Orders held for a check before delivery appear here."
        }
      />
      {items.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.order.ref}>
              <ReviewCard item={item} now={now} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty className="rounded-lg border py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShieldCheckIcon />
            </EmptyMedia>
            <EmptyTitle>Nothing to review</EmptyTitle>
            <EmptyDescription>Every paid order is being delivered automatically or is done.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  )
}
