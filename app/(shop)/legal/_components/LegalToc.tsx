import { ChevronDownIcon } from "lucide-react"

import type { LegalSection } from "./LegalDocument"

/** Contents: a sticky list on desktop, a collapsible list on mobile. No JS needed. */
export function LegalToc({ sections }: { sections: Pick<LegalSection, "id" | "title">[] }) {
  const list = (
    <ol className="flex flex-col">
      {sections.map(({ id, title }, i) => (
        <li key={id}>
          <a
            href={`#${id}`}
            className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="w-5 shrink-0 text-right">{i + 1}.</span>
            {title}
          </a>
        </li>
      ))}
    </ol>
  )

  return (
    <>
      <details className="group rounded-2xl border lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-medium [&::-webkit-details-marker]:hidden">
          Contents
          <ChevronDownIcon aria-hidden="true" className="size-5 transition-transform group-open:rotate-180" />
        </summary>
        <nav aria-label="Contents" className="px-2 pb-3">
          {list}
        </nav>
      </details>
      <nav aria-label="Contents" className="hidden lg:block">
        <div className="sticky top-24">
          <p className="mb-2 px-2 text-sm font-semibold">Contents</p>
          {list}
        </div>
      </nav>
    </>
  )
}
