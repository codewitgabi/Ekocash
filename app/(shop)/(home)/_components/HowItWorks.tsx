import { SectionHeading } from "./SectionHeading"
import { StepChooseArt } from "./StepChooseArt"
import { StepPayArt } from "./StepPayArt"
import { StepReceiveArt } from "./StepReceiveArt"
import { StepsReveal } from "./StepsReveal"

const STEPS = [
  {
    title: "Choose a package",
    body: "Pick how much Game Naira you want. The price is fixed before you pay.",
    art: <StepChooseArt />,
  },
  {
    title: "Pay your way",
    body: "Card, USSD or bank transfer. Flutterwave confirms the payment with your bank.",
    art: <StepPayArt />,
  },
  {
    title: "Receive it in-game",
    body: "A real person sends it to your username, and we email you when it's done.",
    art: <StepReceiveArt />,
  },
]

/** Three steps, revealed as they scroll into view. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading id="how-title" title={<>Three steps. <em>That&apos;s it.</em></>} />

        <StepsReveal className="mt-14 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              data-step
              className="flex flex-col overflow-hidden rounded-3xl bg-muted text-center"
            >
              <div className="px-6 pt-10">
                <span className="data text-lg text-link">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 font-heading text-3xl tracking-tight">{step.title}</h3>
                <p className="mx-auto mt-3 max-w-xs text-pretty text-muted-foreground">{step.body}</p>
              </div>
              <div className="mt-8 flex min-h-56 items-center justify-center px-6 pb-10">
                {step.art}
              </div>
            </li>
          ))}
        </StepsReveal>
      </div>
    </section>
  )
}
