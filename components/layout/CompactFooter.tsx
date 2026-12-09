import Link from "next/link"

import { COMPACT_FOOTER_NAV } from "@/lib/site-nav"

/**
 * Quiet footer for signed-in pages (account, buy flow, checkout, orders):
 * the independence disclaimer and a few help links.
 */
export function CompactFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-6 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        <p className="text-xs leading-relaxed font-medium text-foreground/80">
          Independent service. Not affiliated with, endorsed by or operated by Lagos Life or Vatar Inc.
        </p>
        <nav aria-label="Footer" className="-ml-3 lg:ml-0">
          <ul className="flex flex-wrap">
            {COMPACT_FOOTER_NAV.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="inline-flex min-h-11 items-center rounded-full px-3 text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  )
}
