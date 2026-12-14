import { CircleCheckIcon } from "lucide-react"

import type { SiteSettings } from "@/lib/settings"

import { SectionHeading } from "./SectionHeading"

const PROMISES = [
  "Every payment verified with Flutterwave",
  "Your order page shows each step, live",
  "An email the moment it's delivered",
  "Delivery can't go through? Automatic full refund",
]

/** The delivery promise, worded from the delivery time set in settings. */
export function DeliveryPromise({ settings }: { settings: SiteSettings }) {
  return (
    <section aria-labelledby="promise-title" className="py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          id="promise-title"
          title={
            <>
              A promise we <em>can keep</em>
            </>
          }
        />

        <div className="mt-14 grid overflow-hidden rounded-3xl border bg-card lg:grid-cols-2">
          <div className="flex flex-col items-start gap-5 p-8 sm:p-10">
            <p className="font-heading text-4xl leading-tight tracking-tight text-pretty sm:text-5xl">
              Delivered automatically, any time of day, {settings.deliveryTimeText}.
            </p>
            <p className="max-w-md text-pretty text-muted-foreground">
              As soon as your payment is confirmed, the Game Naira is sent straight to your game account. Your order page updates as it
              happens.
            </p>
          </div>

          <ul className="flex flex-col justify-center gap-5 border-t p-8 sm:p-10 lg:border-t-0 lg:border-l">
            {PROMISES.map((promise) => (
              <li key={promise} className="flex items-start gap-3 text-lg">
                <CircleCheckIcon aria-hidden="true" className="mt-1 size-5 shrink-0 text-link" />
                {promise}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
