import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { buttonVariants } from "@/components/ui/button"
import type { SiteSettings } from "@/lib/settings"
import { cn } from "@/lib/utils"

import { SectionHeading } from "./SectionHeading"

function questions({ brandName, hoursLabel }: SiteSettings) {
  return [
    {
      q: "Is this official?",
      a: `No. ${brandName} is an independent service. We're not affiliated with, endorsed by or operated by Lagos Life or Vatar Inc.`,
    },
    {
      q: "How long does delivery take?",
      a: `We deliver during ${hoursLabel}. Your order page shows every step as it happens, and we email you when it's delivered.`,
    },
    {
      q: "Which payment methods can I use?",
      a: "Card, USSD, or a bank transfer to a one-time account number. Flutterwave processes and verifies every payment, so we never see your card details.",
    },
    {
      q: "Do you ever need my game password?",
      a: "Never. We only need your in-game username. Anyone asking for your password is not us.",
    },
  ]
}

/** Four common questions plus a link to the full FAQ. */
export function FaqPreview({ settings }: { settings: SiteSettings }) {
  return (
    <section aria-labelledby="faq-title" className="py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div className="flex flex-col items-start gap-8">
          <SectionHeading id="faq-title" align="start" title={<>Questions, <em>answered</em></>}>
            Straight answers to what people ask us most.
          </SectionHeading>
          <Link
            href="/faq"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "btn-arrow rounded-full")}
          >
            All FAQs
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
        </div>

        <Accordion className="border-t">
          {questions(settings).map(({ q, a }) => (
            <AccordionItem key={q} value={q} className="border-b">
              <AccordionTrigger className="items-center py-6 font-heading text-xl hover:no-underline sm:text-2xl">
                {q}
              </AccordionTrigger>
              <AccordionContent className="pb-6 text-base text-pretty text-muted-foreground">
                {a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
