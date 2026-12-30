import { cva } from "class-variance-authority"

import { Badge } from "@/components/ui/badge"
import { Price } from "@/components/order/Price"
import { ShortAmount } from "@/components/order/ShortAmount"
import { formatMoney, formatMoneyShort } from "@/lib/money"
import { Units } from "@/components/order/Units"
import type { GamePackage } from "@/lib/packages"
import { cn } from "@/lib/utils"

const cardVariants = cva(
  "group/package @container/package relative isolate flex flex-col rounded-3xl bg-muted text-foreground transition-[transform,box-shadow] duration-300",
  {
    variants: {
      state: {
        default: "has-[a:hover]:-translate-y-1 has-[a:hover]:shadow-[0_18px_40px_-18px_rgb(107_79_59/0.45)]",
        popular: "ring-2 ring-primary has-[a:hover]:-translate-y-1 has-[a:hover]:shadow-[0_18px_40px_-18px_rgb(193_95_60/0.55)]",
        soldOut: "opacity-70",
      },
    },
    defaultVariants: { state: "default" },
  }
)

const TAG_LABEL = { popular: "Popular", "best-value": "Best value" } as const

/**
 * Ticket-style package card. The call to action goes in `children` (a link,
 * a button, …) so each page decides what the card does.
 *
 * The layout follows the card's own width, not the screen's: the same card
 * sits in one to four columns. Below 17rem the price takes its own row and
 * the action spans the card, so a long price never squeezes against it.
 */
export function PackageCard({ pkg, children, className }: { pkg: GamePackage; children?: React.ReactNode; className?: string }) {
  const state = !pkg.available ? "soldOut" : pkg.tag === "popular" ? "popular" : "default"

  return (
    <article aria-label={`${pkg.name} package`} className={cn(cardVariants({ state }), className)}>
      <div className="flex items-center justify-between gap-3 p-6 pb-0">
        <h3 className="text-sm font-medium text-muted-foreground">{pkg.name}</h3>
        {pkg.available && pkg.tag ? <Badge variant={pkg.tag === "popular" ? "brand" : "default"}>{TAG_LABEL[pkg.tag]}</Badge> : null}
        {!pkg.available ? <Badge variant="outline">Sold out</Badge> : null}
      </div>

      <div className="px-6 pt-5 pb-6">
        <Units value={pkg.units} short className="block text-4xl leading-none tracking-tight @[17rem]/package:text-5xl" />
        <span className="mt-2 block text-sm text-muted-foreground">Game Naira</span>
      </div>

      <TicketPerforation />

      <div className="mt-auto flex min-h-20 flex-col items-stretch gap-3 px-6 pt-4 pb-6 @[17rem]/package:flex-row @[17rem]/package:items-center @[17rem]/package:justify-between">
        <div className="min-w-0">
          <span className="block text-xs text-muted-foreground">You pay</span>
          <Price amount={pkg.priceKobo} currency="NGN" short className="block text-xl whitespace-nowrap" />
          {pkg.pricePesewas !== null && (
            <span className="block text-sm whitespace-nowrap text-muted-foreground">
              or <ShortAmount short={formatMoneyShort(pkg.pricePesewas, "GHS")} full={formatMoney(pkg.pricePesewas, "GHS")} />
            </span>
          )}
        </div>
        {pkg.available ? children : <span className="text-sm font-medium text-muted-foreground">Back soon</span>}
      </div>
    </article>
  )
}

/** Dashed tear line with a half-circle notch cut into each side. */
function TicketPerforation() {
  return (
    <div aria-hidden="true" className="relative h-6">
      <span className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full bg-background" />
      <span className="absolute inset-x-5 top-1/2 border-t-2 border-dashed border-foreground/12" />
      <span className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full bg-background" />
    </div>
  )
}
