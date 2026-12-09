"use client"

import { Suspense } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { MAIN_NAV } from "@/lib/site-nav"

/**
 * Desktop navigation links, centred in the header bar. The links render
 * straight away; the current-page highlight streams in once the URL is
 * known (dynamic routes like /buy/[packageId] can't prerender it).
 */
export function MainNav({ className }: { className?: string }) {
  return (
    <nav aria-label="Main" className={className}>
      <Suspense fallback={<NavLinks pathname={null} />}>
        <CurrentNavLinks />
      </Suspense>
    </nav>
  )
}

function CurrentNavLinks() {
  return <NavLinks pathname={usePathname()} />
}

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex items-center gap-1">
      {MAIN_NAV.map(({ href, label }) => {
        const active = !!pathname && (pathname === href || pathname.startsWith(`${href}/`))
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className="inline-flex h-11 items-center rounded-full px-3.5 text-sm font-medium opacity-80 transition-[opacity,background-color] outline-none hover:bg-foreground/5 hover:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:opacity-100"
            >
              {label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
