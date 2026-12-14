import { DeliveryStatusChip } from "@/components/layout/DeliveryStatusChip"
import { getShopStatus } from "@/lib/shop-status"

/** Under the hero calls to action: the delivery chip, plus a short note while delivery is paused. */
export async function HeroDeliveryStatus() {
  const { delivery } = await getShopStatus()

  return (
    <div className="mt-5 flex flex-col items-start gap-3">
      <DeliveryStatusChip delivery={delivery} surface="dark" />
      {delivery === "paused" && (
        <p className="max-w-md text-sm text-pretty text-[#f5efea]/70">
          Delivery is paused for a moment. You can still order: it goes through automatically once delivery resumes, or you&apos;re
          refunded.
        </p>
      )}
    </div>
  )
}
