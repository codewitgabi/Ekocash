const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Trimmed, lower-cased email from a form field. */
export function normaliseEmail(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
}

/** A plausible email address (the real check is the email arriving). */
export function isEmail(value: string): boolean {
  return EMAIL.test(value)
}

export const EMAIL_ERROR = "Enter a valid email address, like you@example.com."
