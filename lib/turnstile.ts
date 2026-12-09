import "server-only"

/**
 * Cloudflare Turnstile check for forms that send emails. Needs
 * TURNSTILE_SECRET_KEY. Production refuses every request without it;
 * local development skips the check (the widget isn't shown either).
 */
export async function verifyTurnstile(token: FormDataEntryValue | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return process.env.NODE_ENV !== "production"
  if (typeof token !== "string" || !token) return false

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      cache: "no-store",
    })
    const data = (await res.json()) as { success?: boolean }
    return data.success === true
  } catch {
    return false
  }
}
