import { WarmBackdrop } from "@/components/common/WarmBackdrop"
import { SampleOrderCard } from "@/components/order/SampleOrderCard"
import type { GamePackage } from "@/lib/packages"

/** Desktop-only panel: a sample order, so people see what they're signing up for. */
export function AuthAside({ samplePackage }: { samplePackage: GamePackage | undefined }) {
  return (
    <aside className="relative isolate hidden min-h-[38rem] flex-col justify-between gap-8 overflow-hidden rounded-[28px] bg-[#141413] p-10 text-[#f5efea] lg:flex">
      <WarmBackdrop />
      <SampleOrderCard samplePackage={samplePackage} />
      <div className="max-w-sm">
        <p className="font-heading text-[1.75rem] leading-tight tracking-tight">
          Follow every order from <em className="text-[#e5947a] italic">paid</em> to delivered.
        </p>
        <p className="mt-3 text-[#f5efea]/70">
          Flutterwave verifies each payment, and a real person sends the Game Naira to your
          username.
        </p>
      </div>
    </aside>
  )
}
