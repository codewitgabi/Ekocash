import Link from "next/link"

import { LEGAL_LAST_UPDATED } from "@/lib/legal"

import { LegalToc } from "./LegalToc"

export type LegalSection = { id: string; title: string; body: React.ReactNode }

/** Shared legal page: title, date, contents, numbered sections, support footer. */
export function LegalDocument({ title, intro, sections }: { title: string; intro: React.ReactNode; sections: LegalSection[] }) {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-10 pb-20 sm:px-8 sm:pt-16 sm:pb-28">
      <header className="max-w-[68ch]">
        <h1 className="font-heading text-[2.75rem] leading-[1.02] font-normal tracking-[-0.02em] text-balance sm:text-6xl">{title}</h1>
        <p className="mt-4 text-sm text-muted-foreground">Last updated {LEGAL_LAST_UPDATED}</p>
        <div className="mt-6 text-lg text-pretty text-muted-foreground">{intro}</div>
      </header>

      <div className="mt-12 grid gap-10 lg:grid-cols-[15rem_1fr] lg:gap-16">
        <LegalToc sections={sections} />
        <div className="max-w-[68ch]">
          {sections.map(({ id, title, body }, i) => (
            <section key={id} id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-t py-8 first:border-t-0 first:pt-0">
              <h2 id={`${id}-title`} className="font-heading text-2xl tracking-tight">
                <span className="mr-2 text-muted-foreground">{i + 1}.</span>
                {title}
              </h2>
              <div className="mt-4 flex flex-col gap-4 leading-relaxed text-pretty [&_a]:text-link [&_a]:underline [&_a]:underline-offset-4 [&_li]:pl-1 [&_strong]:font-semibold [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:pl-5">
                {body}
              </div>
            </section>
          ))}

          <p className="mt-4 rounded-3xl bg-muted px-6 py-5">
            Questions about this page?{" "}
            <Link href="/support" className="text-link underline underline-offset-4">
              Contact support
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  )
}
