"use client"

import { useActionState, useState } from "react"
import Link from "next/link"

import { ChoiceGroup } from "@/components/common/ChoiceGroup"
import { Price } from "@/components/order/Price"
import { Button, buttonVariants } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { formatMoney, type Currency } from "@/lib/money"
import { cn } from "@/lib/utils"

import { placeOrder, type ConfirmState } from "../actions"

type Props = {
  packageId: string
  gameName: string
  /** The package's price in each currency it can be bought in now; naira is always there. */
  prices: { currency: Currency; label: string; amount: number }[]
  preferred: Currency
  /** A Ghanaian account while cedi orders are off: say why this order is in naira. */
  cediUnavailable: boolean
}

/** The currency to pay in, the required "this is exactly my username" tick, then Edit or Continue to payment. */
export function ConfirmForm({ packageId, gameName, prices, preferred, cediUnavailable }: Props) {
  const [state, action, pending] = useActionState<ConfirmState, FormData>(placeOrder.bind(null, packageId), {
    error: null,
  })
  const [currency, setCurrency] = useState<Currency>(prices.some((p) => p.currency === preferred) ? preferred : prices[0].currency)
  const price = prices.find((p) => p.currency === currency) ?? prices[0]

  return (
    <form action={action} className="flex flex-col gap-6">
      {prices.length > 1 ? (
        <ChoiceGroup
          name="currency"
          legend="Pay in"
          choices={prices.map((p) => ({ value: p.currency, label: p.label, detail: formatMoney(p.amount, p.currency) }))}
          value={currency}
          onChange={setCurrency}
        />
      ) : (
        <>
          <input type="hidden" name="currency" value={price.currency} />
          <p className="text-muted-foreground">
            You&apos;ll pay <Price amount={price.amount} currency={price.currency} className="text-foreground" /> on the next step.
            {cediUnavailable && " Paying in cedis isn't available right now, so this order is in naira."}
          </p>
        </>
      )}

      <Field orientation="horizontal" data-invalid={!!state.error || undefined}>
        <Checkbox
          id="confirmed"
          name="confirmed"
          className="mt-0.5 size-5"
          aria-invalid={state.error ? true : undefined}
          aria-describedby="confirm-error"
        />
        <FieldLabel htmlFor="confirmed" className="text-base">
          This is exactly my {gameName} username
        </FieldLabel>
      </Field>

      <p id="confirm-error" role="alert" className="-mt-3 text-sm text-destructive empty:hidden">
        {state.error}
      </p>

      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <Link href={`/buy/${packageId}`} className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "rounded-full sm:flex-1")}>
          Edit username
        </Link>
        <Button type="submit" size="lg" loading={pending} className="rounded-full sm:flex-[1.4]">
          Continue to payment
        </Button>
      </div>
    </form>
  )
}
