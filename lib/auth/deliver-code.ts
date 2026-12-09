import "server-only"

/**
 * Sends the login code email. Emails belong to the backend: set
 * LOGIN_CODE_WEBHOOK_URL to its endpoint, which receives { email, code }.
 * In local development without it, the code is printed in the server log.
 */
export async function deliverLoginCode(email: string, code: string): Promise<void> {
  const endpoint = process.env.LOGIN_CODE_WEBHOOK_URL

  if (!endpoint) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("LOGIN_CODE_WEBHOOK_URL is not set, so login codes can't be emailed.")
    }
    console.info(`[login] code for ${email}: ${code}`)
    // Kept for the local end-to-end tests (GET /api/dev/login-code).
    ;((globalThis as { __ekDevCodes?: Map<string, string> }).__ekDevCodes ??= new Map()).set(email, code)
    return
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, code }),
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`Login code email failed (${res.status}).`)
}
