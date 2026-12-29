"use client"

import { useActionState, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import Script from "next/script"
import { CreditCardIcon, LandmarkIcon, SmartphoneIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { formatMoney } from "@/lib/money"
import type { PublicOrder } from "@/lib/order-types"

import { startBankTransfer, startCardPayment, type CardPayment, type TransferState } from "../actions"
import { FLUTTERWAVE_INLINE_SRC } from "./flutterwave-inline"

type Method = "card" | "transfer"

const PUBLIC_KEY = process.env.NEXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY

/**
 * Flutterwave's pop-up (card or USSD for naira, mobile money or card for
 * cedis) or, for naira orders only, bank transfer; then one Pay button.
 */
export function PaymentChoice({ order, brandName, failed }: { order: PublicOrder; brandName: string; failed: boolean }) {
  const router = useRouter()
  const [cardPending, startCard] = useTransition()
  // Flutterwave's one-time bank accounts take naira only.
  const transferOffered = order.currency === "NGN"
  const [method, setMethod] = useState<Method>(PUBLIC_KEY || !transferOffered ? "card" : "transfer")
  const [scriptReady, setScriptReady] = useState(false)
  const [message, setMessage] = useState<string | null>(
    failed
      ? transferOffered
        ? "Your payment didn't go through. Try again, or pick another way to pay."
        : "Your payment didn't go through. Try again: you can pick mobile money or card in the payment window."
      : null
  )
  const [transfer, transferAction, transferPending] = useActionState<TransferState>(startBankTransfer.bind(null, order.ref), {
    error: null,
  })

  function payByCard() {
    if (!PUBLIC_KEY || !window.FlutterwaveCheckout) {
      setMessage(
        transferOffered
          ? "Card and USSD payments aren't available right now. Pay by bank transfer instead."
          : "Payments aren't available right now. Please try again in a little while."
      )
      return
    }
    setMessage(null)
    // Each attempt gets its own reference from the backend; amount and email come from it too.
    startCard(async () => {
      const attempt = await startCardPayment(order.ref)
      if (!attempt.ok) {
        setMessage(attempt.error)
        if (attempt.reload) router.refresh()
        return
      }
      openInline(attempt)
    })
  }

  function openInline(attempt: Extract<CardPayment, { ok: true }>) {
    window.FlutterwaveCheckout?.({
      public_key: PUBLIC_KEY!,
      tx_ref: attempt.txRef,
      // Flutterwave takes whole naira or cedis; both have 100 subunits.
      amount: attempt.amountKobo / 100,
      currency: attempt.currency,
      payment_options: attempt.paymentOptions,
      redirect_url: `${window.location.origin}/checkout/${order.ref}/return`,
      customer: { email: attempt.customerEmail },
      customizations: { title: brandName, description: `${order.packageName} package · ${order.ref}` },
      onclose: (incomplete) => {
        if (incomplete) setMessage("Payment not completed. You can try again whenever you're ready.")
      },
    })
  }

  return (
    <form
      action={transferAction}
      onSubmit={(event) => {
        if (method === "card") {
          event.preventDefault()
          payByCard()
        }
      }}
      className="flex flex-col gap-5"
    >
      {PUBLIC_KEY && <Script src={FLUTTERWAVE_INLINE_SRC} strategy="afterInteractive" onReady={() => setScriptReady(true)} />}

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 font-medium">How would you like to pay?</legend>
        <RadioGroup value={method} onValueChange={(value) => setMethod(value as Method)} className="gap-3">
          {transferOffered ? (
            <MethodCard
              value="card"
              icon={CreditCardIcon}
              title="Card or USSD"
              hint="Pay in a secure Flutterwave window."
              disabled={!PUBLIC_KEY}
            />
          ) : (
            <MethodCard
              value="card"
              icon={SmartphoneIcon}
              title="Mobile money or card"
              hint="Pay in a secure Flutterwave window."
              disabled={!PUBLIC_KEY}
            />
          )}
          {transferOffered && (
            <MethodCard
              value="transfer"
              icon={LandmarkIcon}
              title="Bank transfer"
              hint="Send the exact amount to a one-time account number."
            />
          )}
        </RadioGroup>
      </fieldset>

      <p role="alert" className="text-sm text-destructive empty:hidden">
        {transfer.error ?? message}
      </p>

      <Button
        type="submit"
        size="lg"
        loading={transferPending || cardPending || (method === "card" && !!PUBLIC_KEY && !scriptReady)}
        className="w-full rounded-full"
      >
        {method === "card" ? `Pay ${formatMoney(order.totalKobo, order.currency)}` : "Get account details"}
      </Button>
    </form>
  )
}

function MethodCard({
  value,
  icon: Icon,
  title,
  hint,
  disabled,
}: {
  value: Method
  icon: typeof CreditCardIcon
  title: string
  hint: string
  disabled?: boolean
}) {
  return (
    <label className="flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border px-5 py-4 transition-colors has-data-checked:border-primary has-data-checked:bg-primary/5 has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50">
      <RadioGroupItem value={value} disabled={disabled} />
      <Icon aria-hidden="true" className="size-5 shrink-0 text-brand" />
      <span className="flex flex-col">
        <span className="font-medium">{title}</span>
        <span className="text-sm text-muted-foreground">{disabled ? "Not available right now" : hint}</span>
      </span>
    </label>
  )
}
