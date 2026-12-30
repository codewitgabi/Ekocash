/** Float types and rules shared by the server and the float screen. */

export const FLOAT_LABEL_MAX = 40
export const FLOAT_REF_MAX = 64
export const FLOAT_NOTE_MAX = 300
/** The most one top-up or count can be: the backend's top-up limit. */
export const FLOAT_UNITS_MAX = 5_000_000_000_000
export const LEDGER_PAGE_SIZE = 50

export const TOPUP_SOURCES = [
  { value: "purchase", label: "Bought from a seller" },
  { value: "transfer", label: "Moved from another game account" },
  { value: "other", label: "Something else" },
] as const

export type TopUpSource = (typeof TOPUP_SOURCES)[number]["value"]

/**
 * topup / adjustment / delivery change the in-game balance.
 * reserve / release only hold or free units for an order being delivered.
 */
export type LedgerType = "topup" | "reserve" | "release" | "delivery" | "adjustment"

export type LedgerEntry = {
  id: string
  at: number
  accountId: string
  accountLabel: string
  type: LedgerType
  /** Always positive, except adjustments, which are signed. */
  units: number
  orderRef: string | null
  note: string | null
  /** null for automatic entries. */
  staffName: string | null
  /** What a top-up cost, in kobo, when recorded. Used for margin in reports. */
  costKobo: number | null
}

export type FloatAccountView = {
  id: string
  label: string
  /** What should be in the game account now. */
  balance: number
  /** Held for orders being delivered. */
  reserved: number
  available: number
  /** Orders holding units from this account. */
  deliveringCount: number
  lastReconciled: { at: number; staffName: string } | null
}
