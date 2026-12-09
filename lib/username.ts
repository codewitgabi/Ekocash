/**
 * In-game username rules, shared by the browser (instant feedback) and the
 * server (the check that counts). Usernames are kept exactly as typed,
 * apart from trimming spaces at either end and dropping a leading "@".
 */

export const USERNAME_MAX = 32
const USERNAME_MIN = 3
const ALLOWED = /^[A-Za-z0-9._-]+$/

/** Trims spaces and drops a leading "@": the field shows its own "@". */
export function normaliseUsername(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/^@+/, "") : ""
}

/** An error message, or null if the username looks valid. */
export function usernameError(username: string): string | null {
  if (!username) return "Enter your in-game username."
  if (username.length < USERNAME_MIN) return `Usernames are at least ${USERNAME_MIN} characters.`
  if (username.length > USERNAME_MAX) return `Usernames are at most ${USERNAME_MAX} characters.`
  if (!ALLOWED.test(username)) return "Use only letters, numbers, dots, dashes and underscores, with no spaces."
  return null
}

/** Longest label for a saved username ("Main account"). */
export const USERNAME_LABEL_MAX = 30
