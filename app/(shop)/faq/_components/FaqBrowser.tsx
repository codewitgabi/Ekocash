"use client"

import { useDeferredValue, useState } from "react"
import { SearchIcon } from "lucide-react"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { FAQ_GROUPS, type FaqItem } from "@/lib/faq"

/** Search box that filters the questions, then the matches grouped by topic. */
export function FaqBrowser({ items }: { items: FaqItem[] }) {
  const [query, setQuery] = useState("")
  const deferred = useDeferredValue(query)
  const words = deferred.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = items.filter((item) => words.every((w) => `${item.q} ${item.a}`.toLowerCase().includes(w)))
  const groups = FAQ_GROUPS.map((group) => ({ group, items: matches.filter((m) => m.group === group) })).filter((g) => g.items.length)

  return (
    <div className="mt-10">
      <InputGroup className="h-12 rounded-full">
        <InputGroupAddon className="pl-4">
          <SearchIcon aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search questions"
          aria-label="Search questions"
          className="h-full pr-4 text-base md:text-base"
        />
      </InputGroup>

      <p role="status" className="sr-only">
        {words.length ? `${matches.length} ${matches.length === 1 ? "question" : "questions"} found` : ""}
      </p>

      {groups.length === 0 ? (
        <p className="mt-10 text-muted-foreground">
          Nothing matches &ldquo;{deferred}&rdquo;. Try another word, or contact support below.
        </p>
      ) : (
        groups.map(({ group, items }) => (
          <section key={group} aria-labelledby={`faq-${slug(group)}`} className="mt-12">
            <h2 id={`faq-${slug(group)}`} className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
              {group}
            </h2>
            <Accordion className="mt-3 border-t">
              {items.map(({ id, q, a }) => (
                <AccordionItem key={id} value={id} className="border-b">
                  <AccordionTrigger className="items-center py-5 font-heading text-xl hover:no-underline">{q}</AccordionTrigger>
                  <AccordionContent className="pb-5 text-base text-pretty text-muted-foreground">{a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        ))
      )}
    </div>
  )
}

function slug(text: string) {
  return text.toLowerCase().replace(/[^a-z]+/g, "-")
}
