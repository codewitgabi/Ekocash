/** Order refs look like EK-7QX2MP: six letters and digits, no 0/O or 1/I. */
const ORDER_REF = /^EK-[A-HJ-NP-Z2-9]{6}$/

/** "ek-7qx2mp " → "EK-7QX2MP". */
export function normaliseOrderRef(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toUpperCase()
}

export function isOrderRef(value: string): boolean {
  return ORDER_REF.test(value)
}

export const ORDER_REF_ERROR = "Order refs look like EK-7QX2MP. You'll find yours in your order email."
