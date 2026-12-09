import { StepProgress } from "@/components/order/StepProgress"

/** Buy flow steps 1–2: a narrow, plain column. No smooth scroll or scroll animation here. */
export default function BuyLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-xl px-5 pt-8 pb-20 sm:px-8 sm:pt-12">
      <StepProgress current="Username" />
      <div className="mt-10">{children}</div>
    </div>
  )
}
