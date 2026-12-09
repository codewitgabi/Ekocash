import { ShieldCheckIcon } from "lucide-react"

import { GlassCard } from "@/components/common/GlassCard"
import { StatusChip } from "@/components/order/StatusChip"
import { Units } from "@/components/order/Units"
import { Separator } from "@/components/ui/separator"
import { TIMELINE_STEPS } from "@/lib/order-status"
import type { GamePackage } from "@/lib/packages"
import { cn } from "@/lib/utils"

const CURRENT_STEP = 3 // "Delivering"

/** Illustrative order on liquid glass, floating over warm shapes (home hero, sign-in panel). */
export function SampleOrderCard({ samplePackage }: { samplePackage: GamePackage | undefined }) {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-md py-6 lg:py-10">
      <span className="absolute -top-6 -right-10 size-72 rounded-full bg-primary sm:size-80" />
      <span className="absolute top-40 -left-10 size-40 rounded-full bg-primary-edge" />
      <span className="absolute -right-4 -bottom-10 size-36 rounded-full bg-brand" />

      <GlassCard className="relative rotate-[-2deg] p-6 text-foreground sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
            Sample order
          </span>
          <StatusChip status="DELIVERING" />
        </div>

        <p className="mt-6 text-sm text-muted-foreground">You&apos;re sending</p>
        <p className="mt-1 font-heading text-4xl leading-tight tracking-tight">
          {samplePackage ? <Units value={samplePackage.units} /> : "[UNITS]"} Game Naira
        </p>
        <p className="mt-1 text-sm">
          to <span className="data">your_username</span>
        </p>

        <Separator className="my-6 bg-foreground/10" />

        <ol className="grid grid-cols-5 gap-1.5">
          {TIMELINE_STEPS.map((step, i) => (
            <li key={step} className="flex flex-col gap-2">
              <span
                className={cn(
                  "h-1.5 rounded-full",
                  i < CURRENT_STEP && "bg-brand",
                  i === CURRENT_STEP && "bg-primary motion-safe:animate-pulse",
                  i > CURRENT_STEP && "bg-foreground/12"
                )}
              />
              <span
                className={cn(
                  "text-[0.7rem] whitespace-nowrap",
                  i <= CURRENT_STEP ? "text-foreground" : "text-muted-foreground",
                  // Phones: only the current step's label fits under its bar.
                  i !== CURRENT_STEP && "max-sm:invisible"
                )}
              >
                {step}
              </span>
            </li>
          ))}
        </ol>

        <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheckIcon className="size-4 text-success" />
          Payment verified with Flutterwave
        </p>
      </GlassCard>
    </div>
  )
}
