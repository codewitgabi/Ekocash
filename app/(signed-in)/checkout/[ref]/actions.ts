"use server"

import { redirect } from "next/navigation"

import { getMyOrder } from "@/lib/customer-orders"
import { setStatus } from "@/lib/orders"

export type TransferState = { error: string | null }

/**
 * Shows this order's one-time account number. The backend gets the account
 * from Flutterwave; until that endpoint is ready, orders have none, so
 * customers are pointed to card or USSD.
 */
export async function startBankTransfer(ref: string): Promise<TransferState> {
  const order = await getMyOrder(ref, `/checkout/${ref}`)
  if (!order) redirect("/packages")
  if (order.status !== "AWAITING_PAYMENT") redirect(`/checkout/${order.ref}`)

  if (order.transfer && order.transfer.expiresAt > Date.now()) redirect(`/checkout/${order.ref}/transfer`)

  const cardAvailable = !!process.env.NEXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY
  return {
    error: cardAvailable
      ? "Bank transfer isn't available right now. Pay by card or USSD instead."
      : "Payments aren't available right now. Please try again in a little while.",
  }
}

/** Cancels an unpaid order. Nothing has been charged at this point. */
export async function cancelOrder(ref: string) {
  const order = await getMyOrder(ref, `/checkout/${ref}`)
  if (order?.status === "AWAITING_PAYMENT") setStatus(order, "EXPIRED")
  redirect("/packages")
}
