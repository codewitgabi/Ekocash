"use server"

import { redirect } from "next/navigation"

import { getSession } from "@/lib/auth/session"
import { cancelMyOrder, findOwnOrder, openBankTransfer, startPaymentAttempt, type PaymentAttempt } from "@/lib/customer-orders"

async function signedIn(ref: string) {
  const session = await getSession()
  if (!session) redirect(`/login?next=${encodeURIComponent(`/checkout/${ref}`)}`)
  return session
}

export type TransferState = { error: string | null }

/** Gets this order's one-time account number from the backend, then shows it. */
export async function startBankTransfer(ref: string): Promise<TransferState> {
  const result = await openBankTransfer(await signedIn(ref), ref)
  if (result.ok) redirect(`/checkout/${ref}/transfer`)
  if (result.reason === "not_payable") redirect(`/checkout/${ref}`)

  return {
    error: process.env.NEXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY
      ? "Bank transfer isn't available right now. Pay by card or USSD instead."
      : "Payments aren't available right now. Please try again in a little while.",
  }
}

export type CardPayment = ({ ok: true } & PaymentAttempt) | { ok: false; error: string; reload?: boolean }

/**
 * A fresh Flutterwave reference for one attempt in its window: card or USSD
 * for a naira order, mobile money or card for a cedi one.
 */
export async function startCardPayment(ref: string): Promise<CardPayment> {
  const session = await signedIn(ref)
  const notPayable: CardPayment = { ok: false, error: "This order can't be paid any more.", reload: true }
  const retry = "We couldn't start the payment just now. Try again in a minute."

  // The method follows the order's own currency, read here rather than taken from the browser.
  const order = await findOwnOrder(session, ref).catch(() => undefined)
  if (order === null) return notPayable
  if (!order) return { ok: false, error: retry }

  const result = await startPaymentAttempt(session, ref, order.currency)
  if (result.ok) return result
  switch (result.reason) {
    case "not_payable":
      return notPayable
    case "unavailable":
      return {
        ok: false,
        error: order.currency === "NGN" ? "We couldn't start the payment just now. Try again in a minute, or pay by bank transfer." : retry,
      }
  }
}

/** Cancels an unpaid order. Nothing has been charged at this point. */
export async function cancelOrder(ref: string): Promise<{ error: string }> {
  const result = await cancelMyOrder(await signedIn(ref), ref)
  if (result === "ok") redirect("/packages")
  if (result === "unavailable") return { error: "We couldn't cancel it just now. Try again in a minute." }
  return {
    error: "This order can't be cancelled now. If you've started a bank transfer, wait for it to confirm or for the account to expire.",
  }
}
