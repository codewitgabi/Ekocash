import { CheckIcon } from "lucide-react"

import { HowSection } from "./HowSection"

/** The three things to sort out before paying. */
export function BeforeYouBuy({ gameName }: { gameName: string }) {
  const items = [
    `If ${gameName} has a "Who can send me money" setting, make sure it lets other players send to you.`,
    "Check your exact in-game username, including capital letters, dots and underscores. Copy it from your profile in the game if you can.",
    "You need to be 18 or older to buy.",
  ]

  return (
    <HowSection id="before-title" title="Before you buy">
      <ul className="flex flex-col gap-4">
        {items.map((text) => (
          <li key={text} className="flex gap-3">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-success-soft">
              <CheckIcon aria-hidden="true" className="size-4 text-success" />
            </span>
            <span className="text-pretty">{text}</span>
          </li>
        ))}
      </ul>
      <p className="mt-6 rounded-2xl bg-muted px-5 py-4 text-sm">
        We never need your game password. Anyone asking for it is not us.
      </p>
    </HowSection>
  )
}
