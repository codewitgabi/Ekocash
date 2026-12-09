import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { buttonVariants } from "@/components/ui/button"
import { pickFaq } from "@/lib/faq"
import type { SiteSettings } from "@/lib/settings"
import { cn } from "@/lib/utils"

import { SectionHeading } from "./SectionHeading"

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
          {pickFaq(settings, ["official", "delivery-time", "payment-methods", "password"]).map(({ id, q, a }) => (
            <AccordionItem key={id} value={id} className="border-b">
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
