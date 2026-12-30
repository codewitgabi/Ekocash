"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowDownIcon } from "lucide-react"

import { Price } from "@/components/order/Price"
import { ShortAmount } from "@/components/order/ShortAmount"
import { Units } from "@/components/order/Units"
import { buttonVariants } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { formatMoney, formatMoneyShort } from "@/lib/money"
import { cn } from "@/lib/utils"

export type CalculatorOption = {
  id: string
  name: string
  units: number
  priceKobo: number
  pricePesewas: number | null
}

/** "You pay / you get" box. Read-only: picking a package only switches between server prices. */
export function PriceCalculatorBox({ options, defaultId }: { options: CalculatorOption[]; defaultId: string }) {
  const [selectedId, setSelectedId] = useState(defaultId)
  const selected = options.find((o) => o.id === selectedId) ?? options[0]

  return (
    <section aria-labelledby="calc-title" className="rounded-3xl border bg-card p-6 sm:p-8">
      <h2 id="calc-title" className="font-heading text-2xl tracking-tight sm:text-3xl">
        You pay, you get
      </h2>

      <RadioGroup
        aria-label="Package"
        value={selectedId}
        onValueChange={(value) => setSelectedId(String(value))}
        className="mt-5 flex flex-wrap gap-2"
      >
        {options.map((o) => (
          <label
            key={o.id}
            className="relative flex h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-medium transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-data-checked:border-primary has-data-checked:bg-primary/10"
          >
            <RadioGroupItem value={o.id} className="mr-2" />
            {o.name}
          </label>
        ))}
      </RadioGroup>

      <div aria-live="polite" className="mt-6 flex flex-col gap-1">
        <div className="rounded-2xl bg-muted px-5 py-4">
          <span className="text-sm text-muted-foreground">You pay</span>
          <Price amount={selected.priceKobo} currency="NGN" short className="block text-3xl sm:text-4xl" />
          {selected.pricePesewas !== null && (
            <span className="text-sm text-muted-foreground">
              or <ShortAmount short={formatMoneyShort(selected.pricePesewas, "GHS")} full={formatMoney(selected.pricePesewas, "GHS")} /> in
              cedis
            </span>
          )}
        </div>
        <span aria-hidden="true" className="mx-auto -my-3 flex size-8 items-center justify-center rounded-full border bg-card">
          <ArrowDownIcon className="size-4" />
        </span>
        <div className="rounded-2xl bg-muted px-5 py-4">
          <span className="text-sm text-muted-foreground">You get</span>
          <span className="block text-3xl sm:text-4xl">
            <Units value={selected.units} short /> <span className="text-xl font-normal text-muted-foreground">Game Naira</span>
          </span>
        </div>
      </div>

      <p className="mt-4 text-sm text-muted-foreground">You see the final total, including any payment fee, before you pay.</p>

      <Link href={`/buy/${selected.id}`} className={cn(buttonVariants({ size: "lg" }), "mt-6 w-full rounded-full")}>
        Buy {selected.name}
      </Link>
    </section>
  )
}
