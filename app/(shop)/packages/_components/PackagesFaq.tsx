import Link from "next/link"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { pickFaq } from "@/lib/faq"
import type { SiteSettings } from "@/lib/settings"

/** The two questions people ask right before buying. */
export function PackagesFaq({ settings }: { settings: SiteSettings }) {
  return (
    <section aria-labelledby="packages-faq-title" className="mt-16 max-w-3xl">
      <h2 id="packages-faq-title" className="font-heading text-2xl tracking-tight sm:text-3xl">
        Before you buy
      </h2>
      <Accordion className="mt-4 border-t">
        {pickFaq(settings, ["wrong-username", "delivery-time"]).map(({ id, q, a }) => (
          <AccordionItem key={id} value={id} className="border-b">
            <AccordionTrigger className="items-center py-5 font-heading text-xl hover:no-underline">{q}</AccordionTrigger>
            <AccordionContent className="pb-5 text-base text-pretty text-muted-foreground">{a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <Link href="/faq" className="mt-5 inline-flex h-11 items-center text-link underline underline-offset-4">
        All FAQs
      </Link>
    </section>
  )
}
