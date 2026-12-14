import { ActivityIcon, RotateCcwIcon, SendIcon, ShieldCheckIcon } from "lucide-react"

import { SectionHeading } from "./SectionHeading"

const REASONS = [
  {
    icon: ShieldCheckIcon,
    title: "Payments verified with Flutterwave",
    body: "We confirm every payment directly with Flutterwave. No screenshots, no guesswork.",
  },
  {
    icon: SendIcon,
    title: "Automatic delivery straight to your account",
    body: "Once your payment is confirmed, the Game Naira is sent straight to your game account, any time of day.",
  },
  {
    icon: ActivityIcon,
    title: "Live order tracking",
    body: "Follow your order from paid to delivered, and get an email when it lands.",
  },
  {
    icon: RotateCcwIcon,
    title: "Automatic refund if a delivery can't go through",
    body: "You get a full refund to the card or bank account you paid from, without asking. The rules are written down in plain English.",
  },
]

/** Trust reasons in a hairline grid. */
export function WhyUs() {
  return (
    <section aria-labelledby="why-title" className="py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          id="why-title"
          title={
            <>
              Built to be <em>trusted</em>
            </>
          }
        >
          Short promises we can keep, written plainly.
        </SectionHeading>

        <ul className="mt-14 grid border-t sm:grid-cols-2 lg:grid-cols-4">
          {REASONS.map(({ icon: Icon, title, body }) => (
            <li
              key={title}
              className="flex flex-col gap-5 border-b py-8 sm:px-8 sm:odd:border-r lg:border-r lg:first:pl-0 lg:last:border-r-0"
            >
              <span className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <h3 className="font-heading text-2xl leading-tight tracking-tight">{title}</h3>
              <p className="text-pretty text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
