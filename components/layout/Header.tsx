"use client"

import * as React from "react"

import { MainNav } from "@/components/layout/MainNav"
import { MobileNav } from "@/components/layout/MobileNav"
import { ThemeToggle } from "@/components/layout/ThemeToggle"
import { Wordmark } from "@/components/layout/Wordmark"
import { useHeaderScrollState } from "@/hooks/useHeaderScrollState"
import { cn } from "@/lib/utils"

type HeaderProps = {
  brandName: string
  /** The delivery status chip (rendered on the server from GET /status). */
  deliveryStatus: React.ReactNode
  /** "Log in" or the account menu (rendered on the server from the session). */
  account: React.ReactNode
  /** The same, laid out for the bottom of the mobile menu. */
  mobileAccount: React.ReactNode
}

/**
 * Full-width sticky header with a solid background, so nothing ever shows
 * through it. Once the page scrolls it gains a hairline border and a soft
 * shadow to separate it from the content passing underneath.
 */
export function Header({ brandName, deliveryStatus, account, mobileAccount }: HeaderProps) {
  const barRef = React.useRef<HTMLElement>(null)
  useHeaderScrollState(barRef)

  return (
    <header
      ref={barRef}
      className={cn(
        "sticky top-0 z-50 border-b border-transparent bg-background text-foreground",
        "transition-[border-color,box-shadow] duration-300",
        "data-scrolled:border-border data-scrolled:shadow-[0_10px_30px_-20px_rgb(107_79_59/0.45)]",
        "dark:data-scrolled:shadow-[0_10px_30px_-20px_rgb(0_0_0/0.9)]"
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-5 sm:h-18 sm:px-8 md:grid md:grid-cols-[1fr_auto_1fr]">
        <Wordmark brandName={brandName} className="justify-self-start" />

        <MainNav className="hidden md:block" />

        <div className="ml-auto flex items-center gap-1 justify-self-end">
          {/* No room in the bar below lg; under md the menu sheet shows the chip instead. */}
          <div className="mr-2 hidden lg:flex">{deliveryStatus}</div>
          <ThemeToggle className="hidden md:inline-flex" />
          {account}
          <MobileNav brandName={brandName} deliveryStatus={deliveryStatus} account={mobileAccount} className="-mr-2 md:hidden" />
        </div>
      </div>
    </header>
  )
}
