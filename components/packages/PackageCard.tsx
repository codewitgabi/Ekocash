import { cva } from "class-variance-authority"

import { Badge } from "@/components/ui/badge"
import { Price } from "@/components/order/Price"
import { Units } from "@/components/order/Units"
import { koboPerThousand, type GamePackage } from "@/lib/packages"
import { cn } from "@/lib/utils"

const cardVariants = cva(
  "group/package relative isolate flex flex-col rounded-3xl bg-muted text-foreground transition-[transform,box-shadow] duration-300",
  {
    variants: {
      state: {
        default:
          "has-[a:hover]:-translate-y-1 has-[a:hover]:shadow-[0_18px_40px_-18px_rgb(107_79_59/0.45)]",
        popular:
          "ring-2 ring-primary has-[a:hover]:-translate-y-1 has-[a:hover]:shadow-[0_18px_40px_-18px_rgb(193_95_60/0.55)]",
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
 */
export function PackageCard({
  pkg,
  children,
  className,
}: {
  pkg: GamePackage
  children?: React.ReactNode
  className?: string
}) {
  const state = !pkg.available ? "soldOut" : pkg.tag === "popular" ? "popular" : "default"

  return (
    <article
      aria-label={`${pkg.name} package`}
      className={cn(cardVariants({ state }), className)}
    >
      <div className="flex items-center justify-between gap-3 p-6 pb-0">
        <h3 className="text-sm font-medium text-muted-foreground">{pkg.name}</h3>
        {pkg.available && pkg.tag ? (
          <Badge variant={pkg.tag === "popular" ? "brand" : "default"}>
            {TAG_LABEL[pkg.tag]}
          </Badge>
        ) : null}
        {!pkg.available ? <Badge variant="outline">Sold out</Badge> : null}
      </div>

      <div className="px-6 pt-5 pb-6">
        <Units value={pkg.units} className="block text-4xl leading-none tracking-tight sm:text-5xl" />
        <span className="mt-2 block text-sm text-muted-foreground">Game Naira</span>
      </div>

      <TicketPerforation />

      <div className="flex min-h-20 items-center justify-between gap-3 px-6 pt-4 pb-6">
        <div>
          <span className="block text-xs text-muted-foreground">You pay</span>
          <Price kobo={pkg.priceKobo} className="text-xl" />
          <span className="block text-xs text-muted-foreground">
            <Price kobo={koboPerThousand(pkg)} className="font-medium" /> per 1,000
          </span>
        </div>
        {pkg.available ? (
          children
        ) : (
          <span className="text-sm font-medium text-muted-foreground">Back soon</span>
        )}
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
