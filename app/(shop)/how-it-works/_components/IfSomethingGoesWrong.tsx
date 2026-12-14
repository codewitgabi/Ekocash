import Link from "next/link"

import { HowSection } from "./HowSection"

const CASES = [
  {
    title: "My payment isn't confirming",
    text: "We check with the bank automatically. Bank transfers can take a few minutes, so keep your order page open; it updates by itself. If it's still pending after 30 minutes, contact support.",
  },
  {
    title: "The username wasn't found, or delivery can't go through",
    text: "We refund you in full automatically, to the card or bank account you paid from. You don't need to do anything.",
  },
  {
    title: "I typed the wrong username",
    text: "Delivery starts as soon as your payment is confirmed, so check your username before you pay. If it doesn't exist in the game, you're refunded automatically. If it belongs to someone else, the Game Naira can't be taken back.",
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
