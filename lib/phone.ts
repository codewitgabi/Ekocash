/** Nigerian mobile number, local (0803…) or international (+234803…). */
const NG_MOBILE = /^(?:\+?234|0)([789]\d{9})$/

/**
 * "0803 123 4567" → "+2348031234567". Returns null for an empty value and
 * undefined for a value that isn't a Nigerian mobile number.
 */
export function normalisePhone(value: unknown): string | null | undefined {
  const raw = String(value ?? "").replace(/[\s()-]/g, "")
  if (!raw) return null
  const match = raw.match(NG_MOBILE)
  return match ? `+234${match[1]}` : undefined
}

export const PHONE_ERROR = "Enter a Nigerian mobile number, like 0803 123 4567, or leave it empty."

/** "+2348031234567" → "08031234567", the way people type it. */
export function formatLocalPhone(phone: string | null): string {
  return phone ? `0${phone.slice(4)}` : ""
}
