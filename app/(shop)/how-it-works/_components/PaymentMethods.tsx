import { CreditCardIcon, HashIcon, LandmarkIcon, type LucideIcon } from "lucide-react"

import { HowSection } from "./HowSection"

const METHODS: { name: string; icon: LucideIcon; how: string; time: string }[] = [
  {
    name: "Card",
    icon: CreditCardIcon,
    how: "A secure Flutterwave window opens. Enter your card details and approve with the code your bank sends.",
    time: "Usually confirms in seconds",
  },
  {
    name: "USSD",
    icon: HashIcon,
    how: "Pick your bank in the Flutterwave window and dial the code it shows from your phone.",
    time: "Usually confirms within a minute",
  },
  {
    name: "Bank transfer",
    icon: LandmarkIcon,
    how: "We show a one-time account number for your order. Send the exact amount from your bank app.",
    time: "Usually confirms in 1–5 minutes",
  },
]

export function PaymentMethods() {
  return (
    <HowSection id="pay-title" title="Ways to pay" intro="Flutterwave processes every payment. We never see your card details.">
      <ul className="grid gap-4 sm:grid-cols-3">
        {METHODS.map(({ name, icon: Icon, how, time }) => (
          <li key={name} className="flex flex-col gap-3 rounded-3xl border px-6 py-6">
            <Icon aria-hidden="true" className="size-6 text-brand" />
            <h3 className="font-medium">{name}</h3>
            <p className="flex-1 text-sm text-pretty text-muted-foreground">{how}</p>
            <p className="text-sm font-medium">{time}</p>
          </li>
        ))}
      </ul>
    </HowSection>
  )
}
