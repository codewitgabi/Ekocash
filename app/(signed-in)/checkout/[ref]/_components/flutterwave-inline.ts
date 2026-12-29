import type { Currency } from "@/lib/money"

/** Types for the subset of Flutterwave Inline (checkout.flutterwave.com/v3.js) used by checkout. */

export type FlutterwaveInlineOptions = {
  public_key: string
  tx_ref: string
  amount: number
  currency: Currency
  payment_options: string
  redirect_url: string
  customer: { email: string }
  customizations: { title: string; description: string }
  onclose: (incomplete: boolean) => void
}

declare global {
  interface Window {
    FlutterwaveCheckout?: (options: FlutterwaveInlineOptions) => void
  }
}

export const FLUTTERWAVE_INLINE_SRC = "https://checkout.flutterwave.com/v3.js"
