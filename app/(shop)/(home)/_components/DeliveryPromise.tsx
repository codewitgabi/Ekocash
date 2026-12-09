import { CircleCheckIcon } from "lucide-react"

import type { SiteSettings } from "@/lib/settings"

import { SectionHeading } from "./SectionHeading"

const PROMISES = [
  "Every payment verified with Flutterwave",
  "Your order page shows each step, live",
  "An email the moment it's delivered",
  "Paid but not delivered? Full refund",
]

/**
 * Honest delivery promise. Shows the average delivery time only once real
 * data exists in settings; until then, only the hours.
 */
export function DeliveryPromise({ settings }: { settings: SiteSettings }) {
  const { averageDeliveryMinutes: avg, hoursLabel } = settings

  return (
    <section aria-labelledby="promise-title" className="py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading id="promise-title" title={<>A promise we <em>can keep</em></>} />

        <div className="mt-14 grid overflow-hidden rounded-3xl border bg-card lg:grid-cols-2">
          <div className="flex flex-col items-start gap-5 p-8 sm:p-10">
            {avg ? (
              <p className="font-heading text-5xl leading-none tracking-tight sm:text-6xl">
                <span className="data">{avg}</span> minutes
                <span className="mt-3 block text-lg text-muted-foreground">
                  average during {hoursLabel}
                </span>
              </p>
            ) : (
              <p className="font-heading text-4xl leading-tight tracking-tight sm:text-5xl">
                We deliver during <span className="data">{hoursLabel}</span>
              </p>
            )}
            <p className="max-w-md text-pretty text-muted-foreground">
              Orders placed outside these hours are delivered as soon as we open. Your order page
              always shows where things stand.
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
