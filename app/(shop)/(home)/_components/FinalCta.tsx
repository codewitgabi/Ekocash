import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { SectionHeading } from "./SectionHeading"

/** Closing band that sends people to the full package list. */
export function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="px-2 pb-3 sm:px-3">
      <div className="rounded-[28px] bg-secondary px-5 py-20 sm:py-28">
        <SectionHeading
          id="cta-title"
          title={
            <>
              Ready? <em>Pick a package.</em>
            </>
          }
        >
          Choose an amount, check your username, pay, and we&apos;ll take it from there.
        </SectionHeading>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/packages" className={cn(buttonVariants({ size: "lg" }), "rounded-full px-8")}>
            See packages
          </Link>
          <Link
            href="/track"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "rounded-full border-secondary-foreground/25 bg-transparent px-8 dark:bg-transparent"
            )}
          >
            Track an order
          </Link>
        </div>
      </div>
    </section>
  )
}
