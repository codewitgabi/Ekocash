import { AtSignIcon, CalendarClockIcon, CircleUserRoundIcon, ReceiptIcon, ShieldCheckIcon } from "lucide-react"

import { formatKobo } from "@/lib/money"
import type { PublicLimits } from "@/lib/settings"

/** Order caps (only the ones that are set) and the house rules. */
export function LimitsStrip({ limits }: { limits: PublicLimits }) {
  const rules = [
    limits.perOrderMaxKobo !== null && { icon: ReceiptIcon, text: `Up to ${formatKobo(limits.perOrderMaxKobo)} per order` },
    limits.dailyMaxKobo !== null && { icon: CalendarClockIcon, text: `Up to ${formatKobo(limits.dailyMaxKobo)} per day` },
    { icon: CircleUserRoundIcon, text: "18+ only" },
    { icon: AtSignIcon, text: "Delivered to the username you enter, so check it carefully" },
    { icon: ShieldCheckIcon, text: "Pay by card, USSD or bank transfer, verified by Flutterwave" },
  ].filter((rule) => rule !== false)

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
