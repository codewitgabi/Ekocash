import { DeliveryStatusChip } from "@/components/layout/DeliveryStatusChip"
import { getShopStatus } from "@/lib/shop-status"

/** The header's delivery chip, from the live delivery status. */
export async function HeaderDeliveryStatus({ className }: { className?: string }) {
  const { delivery } = await getShopStatus()
  return <DeliveryStatusChip delivery={delivery} className={className} />
}
