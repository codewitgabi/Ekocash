import { NoticeBanner } from "@/components/layout/NoticeBanner"
import { getShopStatus } from "@/lib/shop-status"

/** Banners from the live delivery status: delivery paused, packages sold out. */
export async function StatusBanners() {
  const { delivery, someSoldOut } = await getShopStatus()

  return (
    <>
      {delivery === "paused" && (
        <NoticeBanner
          tone="warning"
          message="Delivery is paused for a moment. Orders still go through automatically once it resumes, or you're refunded."
        />
      )}
      {someSoldOut && <NoticeBanner message="Some packages are sold out." />}
    </>
  )
}
