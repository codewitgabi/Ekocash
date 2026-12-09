import Link from "next/link"

import { HowSection } from "./HowSection"

const CASES = [
  {
    title: "I typed the wrong username",
    text: "Contact support with your order ref straight away. If we haven't delivered yet, we can fix it. Once delivered, Game Naira can't be taken back.",
  },
  {
    title: "My payment isn't confirming",
    text: "Bank transfers can take a few minutes. Keep your order page open. If it's still pending after 30 minutes, contact support.",
  },
  {
    title: "Delivery failed",
    text: "We'll contact you to try again or refund you in full. You don't need to do anything first.",
  },
]

export function IfSomethingGoesWrong() {
  return (
    <HowSection id="wrong-title" title="If something goes wrong">
      <dl className="flex flex-col divide-y border-y">
        {CASES.map(({ title, text }) => (
          <div key={title} className="py-5">
            <dt className="font-medium">{title}</dt>
            <dd className="mt-1 text-pretty text-muted-foreground">{text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-muted-foreground">
        Read our{" "}
        <Link href="/legal/refunds" className="text-link underline underline-offset-4">
          refund policy
        </Link>{" "}
        or{" "}
        <Link href="/support" className="text-link underline underline-offset-4">
          contact support
        </Link>
        .
      </p>
    </HowSection>
  )
}
