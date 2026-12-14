import { getShopStatus } from "@/lib/shop-status"

/** Under the hero calls to action: a short note while delivery is paused, nothing otherwise. */
export async function HeroDeliveryStatus() {
  const { delivery } = await getShopStatus()
  if (delivery !== "paused") return null

  return (
    <p className="mt-5 max-w-md text-sm text-pretty text-[#f5efea]/70">
      Delivery is paused for a moment. You can still order: it goes through automatically once delivery resumes, or you&apos;re refunded.
    </p>
  )
}
