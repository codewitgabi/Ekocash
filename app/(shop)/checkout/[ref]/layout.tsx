import { OfflineNotice } from "@/components/common/OfflineNotice"
import { StepProgress } from "@/components/order/StepProgress"

/** Step 3 of the buy flow. Plain and light: no animation libraries here. */
export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-xl px-5 pt-8 pb-20 sm:px-8 sm:pt-12">
      <StepProgress current="Pay" />
      <div className="mt-10">{children}</div>
      <OfflineNotice />
    </div>
  )
}
