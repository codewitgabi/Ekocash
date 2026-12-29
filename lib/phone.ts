import type { Country } from "@/lib/money"

/**
 * Nigerian and Ghanaian mobile numbers, local or international, stored as
 * E.164. Nigerian numbers are 11 digits locally (0803…), Ghanaian ones 10
 * (024…, 05x…), so the two never overlap.
 */
const NG_MOBILE = /^(?:\+?234|0)([789]\d{9})$/
const GH_MOBILE = /^(?:\+?233|0)([25]\d{8})$/

/**
 * "0803 123 4567" → "+2348031234567", "024 123 4567" → "+233241234567".
 * Returns null for an empty value and undefined for a value that isn't a
 * Nigerian or Ghanaian mobile number.
 */
export function normalisePhone(value: unknown): string | null | undefined {
  const raw = String(value ?? "").replace(/[\s()-]/g, "")
  if (!raw) return null
  const ng = raw.match(NG_MOBILE)
  if (ng) return `+234${ng[1]}`
  const gh = raw.match(GH_MOBILE)
  return gh ? `+233${gh[1]}` : undefined
}

export const PHONE_ERROR = "Enter a Nigerian or Ghanaian mobile number, like 0803 123 4567 or 024 123 4567, or leave it empty."

/** An example number for the placeholder, in the account's country. */
export function phonePlaceholder(country: Country): string {
  return country === "GH" ? "024 123 4567" : "0803 123 4567"
}

/** "+2348031234567" → "08031234567", "+233241234567" → "0241234567": the way people type them. */
export function formatLocalPhone(phone: string | null): string {
  if (!phone) return ""
  return phone.startsWith("+234") || phone.startsWith("+233") ? `0${phone.slice(4)}` : phone
}
