"use client"

import * as React from "react"
import Link from "next/link"
import { MenuIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { ThemeToggle } from "@/components/layout/ThemeToggle"
import { Wordmark } from "@/components/layout/Wordmark"
import { MAIN_NAV } from "@/lib/site-nav"
import { cn } from "@/lib/utils"

/** Hamburger menu for small screens: a sheet that drops down from the top. */
export function MobileNav({
  brandName,
  account,
  className,
}: {
  brandName: string
  account: React.ReactNode
  className?: string
}) {
  const [open, setOpen] = React.useState(false)
  const close = () => setOpen(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open menu"
            className={cn(
              "size-11 rounded-full",
              className
            )}
          />
        }
      >
        <MenuIcon className="size-5" />
      </SheetTrigger>
      <SheetContent
        side="top"
        showCloseButton={false}
        className="max-h-svh gap-0 overflow-y-auto rounded-b-3xl p-0"
      >
        {/* Named for screen readers only; the panel shows the brand instead. */}
        <SheetTitle className="sr-only">Menu</SheetTitle>
        {/* Same height and padding as the header bar, so the panel lines up with it. */}
        <div className="flex h-16 items-center justify-between gap-2 border-b px-5">
          {/* The wordmark links home; close the sheet when it's tapped. */}
          <span onClick={close}>
            <Wordmark brandName={brandName} />
          </span>
          <div className="-mr-2 flex items-center gap-1">
            <ThemeToggle />
            <SheetClose
              render={
                <Button variant="ghost" size="icon" aria-label="Close menu" className="size-11 rounded-full" />
              }
            >
              <XIcon className="size-5" />
            </SheetClose>
          </div>
        </div>
        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="flex flex-col">
            {MAIN_NAV.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={close}
                  className="flex h-14 items-center rounded-xl px-3 text-lg font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {/* Account links come from the server; close the menu when one is followed. */}
        <div
          className="border-t p-5"
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) close()
          }}
        >
          {account}
        </div>
      </SheetContent>
    </Sheet>
  )
}
