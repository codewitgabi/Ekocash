"use client"

import { Suspense } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/usernames", label: "Usernames" },
  { href: "/account/profile", label: "Profile" },
]

/** Section links. Scrolls sideways on small screens instead of wrapping. */
export function AccountNav() {
  return (
    <nav aria-label="Account" className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
      <Suspense fallback={<Links pathname={null} />}>
        <CurrentLinks />
      </Suspense>
    </nav>
  )
}

function CurrentLinks() {
  return <Links pathname={usePathname()} />
}

function Links({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex w-max gap-1 rounded-full bg-muted p-1">
      {LINKS.map(({ href, label }) => {
        const current = pathname === href
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex h-11 items-center rounded-full px-5 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                current ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
