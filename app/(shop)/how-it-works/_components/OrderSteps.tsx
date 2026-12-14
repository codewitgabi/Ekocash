import { BadgeCheckIcon, ClipboardListIcon, TruckIcon, WalletIcon, type LucideIcon } from "lucide-react"

import { HowSection } from "./HowSection"

/** Named exactly like the steps on the order page, so they're familiar later. */
const STEPS: { name: string; icon: LucideIcon; text: string }[] = [
  { name: "Created", icon: ClipboardListIcon, text: "You pick a package and confirm your in-game username. You have 30 minutes to pay." },
  { name: "Paid", icon: WalletIcon, text: "Flutterwave confirms your payment with your bank. No screenshots needed." },
  { name: "Delivering", icon: TruckIcon, text: "The Game Naira is on its way to your username." },
  { name: "Delivered", icon: BadgeCheckIcon, text: "It's in your game balance. We email you to say it's done." },
]

export function OrderSteps() {
  return (
    <HowSection
      id="steps-title"
      title="From order to delivery"
      intro="Your order page shows these steps live, so you always know where things are."
    >
      <ol className="flex flex-col">
        {STEPS.map(({ name, icon: Icon, text }, i) => (
          <li key={name} className="relative flex gap-5 pb-8 last:pb-0">
            {i < STEPS.length - 1 && <span aria-hidden="true" className="absolute top-12 bottom-0 left-6 w-px bg-border" />}
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted">
              <Icon aria-hidden="true" className="size-5 text-brand" />
            </span>
            <div className="pt-2.5">
              <h3 className="font-medium">
                <span className="mr-2 text-muted-foreground">{i + 1}.</span>
                {name}
              </h3>
              <p className="mt-1 text-pretty text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-8 rounded-2xl bg-muted px-5 py-4 text-pretty">
        Delivery is automatic. As soon as your payment is confirmed, the Game Naira is sent to your username.
      </p>
    </HowSection>
  )
}
