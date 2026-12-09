"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { MAIN_NAV } from "@/lib/site-nav"
import { cn } from "@/lib/utils"

/** Desktop navigation links, centred in the header bar. */
export function MainNav({ className }: { className?: string }) {
  const pathname = usePathname()

  return (
    <nav aria-label="Main" className={className}>
      <ul className="flex items-center gap-1">
        {MAIN_NAV.map(({ href, label }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-11 items-center rounded-full px-3.5 text-sm font-medium opacity-80 transition-[opacity,background-color] outline-none hover:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:opacity-100",
                  "hover:bg-foreground/5"
                )}
              >
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
