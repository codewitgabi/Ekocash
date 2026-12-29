import { AtSignIcon, CalendarClockIcon, CircleUserRoundIcon, ReceiptIcon, ShieldCheckIcon } from "lucide-react"

import { capText } from "@/lib/order-caps"
import type { SiteSettings } from "@/lib/settings"

/** Order caps (only the ones that are set) and the house rules. */
export function LimitsStrip({ settings }: { settings: Pick<SiteSettings, "limits" | "ghsRate"> }) {
  const perOrder = capText(settings, "perOrderMax")
  const daily = capText(settings, "dailyMax")
  const rules = [
    perOrder && { icon: ReceiptIcon, text: `Up to ${perOrder.amount} per order${perOrder.scope}` },
    daily && { icon: CalendarClockIcon, text: `Up to ${daily.amount} per day${daily.scope}` },
    { icon: CircleUserRoundIcon, text: "18+ only" },
    { icon: AtSignIcon, text: "Delivered to the username you enter, so check it carefully" },
    {
      icon: ShieldCheckIcon,
      text: settings.ghsRate
        ? "Pay in naira by card, USSD or bank transfer, or in cedis by mobile money or card, verified by Flutterwave"
        : "Pay by card, USSD or bank transfer, verified by Flutterwave",
    },
  ].filter((rule) => !!rule)

  return (
    <section aria-labelledby="rules-title" className="rounded-3xl bg-secondary p-6 sm:p-8">
      <h2 id="rules-title" className="font-heading text-2xl tracking-tight sm:text-3xl">
        Good to know
      </h2>
      <ul className="mt-5 flex flex-col gap-4">
        {rules.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-3">
            <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
