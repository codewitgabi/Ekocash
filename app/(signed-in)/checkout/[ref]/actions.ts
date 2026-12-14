"use server"

import { redirect } from "next/navigation"

import { getSession } from "@/lib/auth/session"
import { cancelMyOrder, openBankTransfer, startPaymentAttempt } from "@/lib/customer-orders"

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

export type CardPayment =
  { ok: true; txRef: string; amountKobo: number; customerEmail: string } | { ok: false; error: string; reload?: boolean }

/** A fresh Flutterwave reference for one card or USSD attempt. */
export async function startCardPayment(ref: string): Promise<CardPayment> {
  const result = await startPaymentAttempt(await signedIn(ref), ref)
  if (result.ok) return { ok: true, txRef: result.txRef, amountKobo: result.amountKobo, customerEmail: result.customerEmail }
  switch (result.reason) {
    case "not_payable":
      return { ok: false, error: "This order can't be paid any more.", reload: true }
    case "ordering_closed":
      return {
        ok: false,
        error: result.reopensLabel ? `We're not taking payments right now. ${result.reopensLabel}` : "We're not taking payments right now.",
      }
    case "unavailable":
      return { ok: false, error: "We couldn't start the payment just now. Try again in a minute, or pay by bank transfer." }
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
