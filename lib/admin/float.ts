import "server-only"

import { randomUUID } from "node:crypto"
import { updateTag } from "next/cache"

import { recordAudit } from "@/lib/admin/audit"
import { TOPUP_SOURCES, type FloatAccountView, type LedgerEntry, type LedgerType, type TopUpSource } from "@/lib/admin/float-types"
import type { Staff } from "@/lib/admin/staff"
import { formatUnits } from "@/lib/money"
import type { Order } from "@/lib/orders"

/**
 * Game cash on hand ("float"), per in-game account, with an append-only
 * ledger. Server memory until the backend's float API is connected; resets
 * on restart. The backend will hold reservations in the same transaction
 * as the claim.
 */

type FloatAccount = { id: string; label: string; balance: number; lastReconciled: { at: number; staffName: string } | null }
type Reservation = { orderRef: string; accountId: string; units: number }
type FloatStore = { accounts: Map<string, FloatAccount>; reservations: Map<string, Reservation>; ledger: LedgerEntry[] }

const store: FloatStore = ((globalThis as { __ekFloat?: FloatStore }).__ekFloat ??= {
  accounts: new Map(),
  reservations: new Map(),
  ledger: [],
})

// Entries kept across a dev reload may predate the cost field.
for (const entry of store.ledger) entry.costKobo ??= null

/** Cache tag for package availability, which follows the float. */
export const PACKAGES_TAG = "packages"

// Local development starts with one account so the queue can be used straight away.
if (process.env.NODE_ENV !== "production" && store.accounts.size === 0) {
  const account: FloatAccount = { id: randomUUID(), label: "Main account", balance: 0, lastReconciled: null }
  store.accounts.set(account.id, account)
  move(account, "topup", 1_000_000, { note: "Opening balance", staffName: null })
}

function move(
  account: FloatAccount,
  type: LedgerType,
  units: number,
  extra: { orderRef?: string; note?: string | null; staffName: string | null; costKobo?: number | null }
) {
  if (type === "topup" || type === "adjustment") account.balance += units
  if (type === "delivery") account.balance -= units
  store.ledger.push({
    id: randomUUID(),
    at: Date.now(),
    accountId: account.id,
    accountLabel: account.label,
    type,
    units,
    orderRef: extra.orderRef ?? null,
    note: extra.note ?? null,
    staffName: extra.staffName,
    costKobo: extra.costKobo ?? null,
  })
}

function view(account: FloatAccount): FloatAccountView {
  const held = [...store.reservations.values()].filter((r) => r.accountId === account.id)
  const reserved = held.reduce((sum, r) => sum + r.units, 0)
  return {
    id: account.id,
    label: account.label,
    balance: account.balance,
    reserved,
    available: account.balance - reserved,
    deliveringCount: held.length,
    lastReconciled: account.lastReconciled,
  }
}

/** Every ledger entry, oldest first (for reports). */
export function ledgerEntries(): readonly LedgerEntry[] {
  return store.ledger
}

/** Accounts in the order they were added. */
export function floatAccounts(): FloatAccountView[] {
  return [...store.accounts.values()].map(view)
}

/** The most any one account can send now; null when no accounts are set up. */
export function largestAvailable(): number | null {
  const accounts = floatAccounts()
  return accounts.length ? Math.max(...accounts.map((a) => a.available)) : null
}

export function ledgerPage(page: number, size: number) {
  const total = store.ledger.length
  const pageCount = Math.max(1, Math.ceil(total / size))
  const current = Math.min(Math.max(1, page), pageCount)
  const newestFirst = store.ledger.slice().reverse()
  return { entries: newestFirst.slice((current - 1) * size, current * size), total, page: current, pageCount }
}

/** Which account an order's units are held in. */
export function reservationFor(orderRef: string): { accountLabel: string; units: number } | null {
  const reservation = store.reservations.get(orderRef)
  const account = reservation && store.accounts.get(reservation.accountId)
  return reservation && account ? { accountLabel: account.label, units: reservation.units } : null
}

/**
 * Runs a float change, then expires packages if the most any account can
 * send changed, so the next shop visit shows the right "Sold out" badges.
 * updateTag only works in server actions, which is where every float change
 * starts.
 */
function changingStock<T>(run: () => T): T {
  const before = largestAvailable()
  const result = run()
  if (largestAvailable() !== before) updateTag(PACKAGES_TAG)
  return result
}

// ── Order lifecycle (called by the queue) ──────────────────────────────

/**
 * Holds the order's units in the account with the most available.
 * Keeps an existing hold (e.g. after a lapsed claim). False if no account
 * can cover it. With no accounts set up, there's nothing to hold.
 */
export function reserveForOrder(order: Order, staffName: string): boolean {
  if (store.reservations.has(order.ref) || store.accounts.size === 0) return true
  const account = floatAccounts()
    .filter((a) => a.available >= order.units)
    .sort((a, b) => b.available - a.available)[0]
  if (!account) return false
  return changingStock(() => {
    store.reservations.set(order.ref, { orderRef: order.ref, accountId: account.id, units: order.units })
    move(store.accounts.get(account.id)!, "reserve", order.units, { orderRef: order.ref, staffName })
    return true
  })
}

/** Frees the order's held units, if any (released, failed or refunded). */
export function releaseForOrder(orderRef: string, note: string, staffName: string) {
  const reservation = store.reservations.get(orderRef)
  const account = reservation && store.accounts.get(reservation.accountId)
  if (!reservation || !account) return
  changingStock(() => {
    store.reservations.delete(orderRef)
    move(account, "release", reservation.units, { orderRef, note, staffName })
  })
}

/** The units left the game account: takes them off the balance. */
export function spendForOrder(order: Order, staffName: string) {
  const reservation = store.reservations.get(order.ref)
  const account = reservation
    ? store.accounts.get(reservation.accountId)
    : [...store.accounts.values()].sort((a, b) => view(b).available - view(a).available)[0]
  if (!account) return
  changingStock(() => {
    store.reservations.delete(order.ref)
    move(account, "delivery", order.units, { orderRef: order.ref, staffName })
  })
}

/**
 * Local development only: a dated top-up with a cost, slotted into the
 * ledger in time order, so reports have history to show.
 */
export function backdateTopUp(units: number, costKobo: number, at: number) {
  if (process.env.NODE_ENV === "production") return
  const account = store.accounts.values().next().value
  if (!account) return
  account.balance += units
  const entry: LedgerEntry = {
    id: randomUUID(),
    at,
    accountId: account.id,
    accountLabel: account.label,
    type: "topup",
    units,
    orderRef: null,
    note: "Earlier stock",
    staffName: null,
    costKobo,
  }
  const index = store.ledger.findIndex((e) => e.at > at)
  store.ledger.splice(index === -1 ? store.ledger.length : index, 0, entry)
}

// ── Admin actions ──────────────────────────────────────────────────────

const actor = (staff: Staff) => ({ id: staff.id, name: staff.name })

export function addFloatAccount(staff: Staff, label: string): "ok" | "duplicate" {
  if ([...store.accounts.values()].some((a) => a.label.toLowerCase() === label.toLowerCase())) return "duplicate"
  const account: FloatAccount = { id: randomUUID(), label, balance: 0, lastReconciled: null }
  store.accounts.set(account.id, account)
  recordAudit({ actor: actor(staff), action: "float.account_added", summary: `Added float account “${label}”` })
  return "ok"
}

export function recordTopUp(
  staff: Staff,
  accountId: string,
  units: number,
  source: TopUpSource,
  reference: string,
  costKobo: number | null
): boolean {
  const account = store.accounts.get(accountId)
  if (!account) return false
  const sourceLabel = TOPUP_SOURCES.find((s) => s.value === source)?.label ?? source
  changingStock(() => move(account, "topup", units, { note: `${sourceLabel} · ${reference}`, staffName: staff.name, costKobo }))
  recordAudit({
    actor: actor(staff),
    action: "float.topup",
    summary: `Topped up ${account.label} by ${formatUnits(units)}`,
    detail: { account: account.label, units, source, reference, costKobo, balanceAfter: account.balance },
  })
  return true
}

export type ReconcileResult = "ok" | "not_found" | "changed" | "reason_needed"

/**
 * Compares the count from the game with what we expect. A difference is
 * booked as an adjustment with the admin's reason. `expectedBalance` is the
 * balance the admin saw, so a delivery in the meantime isn't miscounted.
 */
export function reconcile(staff: Staff, accountId: string, counted: number, expectedBalance: number, reason: string): ReconcileResult {
  const account = store.accounts.get(accountId)
  if (!account) return "not_found"
  if (account.balance !== expectedBalance) return "changed"
  const difference = counted - account.balance
  if (difference !== 0 && !reason) return "reason_needed"

  if (difference !== 0) {
    changingStock(() => move(account, "adjustment", difference, { note: reason, staffName: staff.name }))
  }
  account.lastReconciled = { at: Date.now(), staffName: staff.name }
  const sign = difference > 0 ? "+" : "−"
  recordAudit({
    actor: actor(staff),
    action: difference === 0 ? "float.reconciled" : "float.adjusted",
    summary:
      difference === 0
        ? `Reconciled ${account.label}: matches`
        : `Reconciled ${account.label}: adjusted ${sign}${formatUnits(Math.abs(difference))}`,
    detail: { account: account.label, expected: expectedBalance, counted, difference, reason: reason || null },
  })
  return "ok"
}
