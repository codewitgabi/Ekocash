import { createHmac, randomBytes } from "node:crypto"

import { expect, type APIRequestContext, type Page } from "@playwright/test"

/**
 * Signed-in tests need a running backend with these test hooks, each URL given
 * by an environment variable. playwright.config.ts points them at
 * e2e/mock-backend.mjs unless E2E_BACKEND_URL names a real backend.
 *   E2E_LOGIN_CODE_URL   GET, returns { code } for ?email=  (the last code sent)
 *   E2E_CREATE_STAFF_URL POST, returns { email, password } for ?role=
 *   E2E_PAY_ORDER_URL    POST, marks ?ref= paid as Flutterwave's webhook would
 *   E2E_PAID_ORDER_URL   POST, returns { paid: [ref] }: a new customer's paid order (?flag=underpaid holds it;
 *                        ?outcome=unconfirmed, notfound or onhold sets how its automatic delivery ends)
 *   E2E_DELIVERY_STALLED_URL POST, alerts admins that delivery stalled (?reason=worker_silent, or
 *                        orders_refunded with ?refunded=)
 * Tests whose hooks are unset are skipped; public-page tests always run.
 */
export const backendHooks = {
  loginCode: process.env.E2E_LOGIN_CODE_URL,
  createStaff: process.env.E2E_CREATE_STAFF_URL,
  payOrder: process.env.E2E_PAY_ORDER_URL,
  paidOrder: process.env.E2E_PAID_ORDER_URL,
  deliveryStalled: process.env.E2E_DELIVERY_STALLED_URL,
}
export const SKIP_CUSTOMER = !backendHooks.loginCode && "Needs the backend running and E2E_LOGIN_CODE_URL (see e2e/helpers.ts)"
export const SKIP_PAYMENT = !backendHooks.payOrder && "Needs E2E_PAY_ORDER_URL on the backend (see e2e/helpers.ts)"
export const SKIP_STALLED = !backendHooks.deliveryStalled && "Needs E2E_DELIVERY_STALLED_URL on the backend (see e2e/helpers.ts)"
export const SKIP_STAFF =
  !(backendHooks.createStaff && backendHooks.paidOrder) &&
  "Needs the backend running, E2E_CREATE_STAFF_URL and E2E_PAID_ORDER_URL (see e2e/helpers.ts)"

/** A fresh address per test, so tests don't share customers. */
export function testEmail(label: string): string {
  return `e2e-${label}-${randomBytes(4).toString("hex")}@example.com`
}

/** RFC 6238 TOTP (SHA-1, 6 digits, 30 s), as an authenticator app computes it. */
export function totp(base32Secret: string, at = Date.now()): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
  let bits = ""
  for (const char of base32Secret.replace(/[\s=]/g, "").toUpperCase()) bits += alphabet.indexOf(char).toString(2).padStart(5, "0")
  const key = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)))
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 1000 / 30)))
  const hmac = createHmac("sha1", key).update(counter).digest()
  const offset = hmac[hmac.length - 1] & 0xf
  const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000
  return String(code).padStart(6, "0")
}

/** Waits for the bot check (Cloudflare's always-pass test keys) to hand the form its token. */
export async function waitForBotCheck(page: Page) {
  const token = page.locator('input[name="cf-turnstile-response"]')
  if ((await token.count()) === 0)
    await token
      .first()
      .waitFor({ state: "attached", timeout: 15_000 })
      .catch(() => {})
  if ((await token.count()) > 0) await expect(token.first()).not.toHaveValue("", { timeout: 20_000 })
}

/**
 * Signs a customer in with the emailed code (read from the login-code test
 * hook), finishing first login if asked, as a customer in `country`.
 */
export async function signInCustomer(
  page: Page,
  request: APIRequestContext,
  email: string,
  next = "/packages",
  country: "Nigeria" | "Ghana" = "Nigeria"
) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`)
  await page.getByLabel("Email address").fill(email)
  await waitForBotCheck(page)
  await page.getByRole("button", { name: /continue/i }).click()
  await page.waitForURL("**/login/verify")

  const res = await request.get(`${backendHooks.loginCode}?email=${encodeURIComponent(email)}`)
  expect(res.ok()).toBeTruthy()
  const { code } = (await res.json()) as { code: string }
  await page.locator("#code").fill(code)

  await page.waitForURL((url) => !url.pathname.startsWith("/login"))
  if (new URL(page.url()).pathname === "/welcome") {
    await page.getByRole("checkbox", { name: "I'm 18 or older" }).check()
    await page.getByRole("checkbox", { name: /terms/i }).check()
    await page.getByRole("radio", { name: country }).check()
    await page.getByRole("button", { name: "Continue" }).click()
    await page.waitForURL((url) => url.pathname !== "/welcome")
  }
}

export type StaffLogin = { email: string; password: string }

export async function createStaff(request: APIRequestContext, role: "admin" | "reporting"): Promise<StaffLogin> {
  const res = await request.post(`${backendHooks.createStaff}?role=${role}`)
  expect(res.ok()).toBeTruthy()
  return (await res.json()) as StaffLogin
}

/** First staff sign-in: password, authenticator setup (code computed from the shown key), backup codes. */
export async function signInNewStaff(page: Page, login: StaffLogin) {
  await page.goto("/admin/login")
  await page.getByLabel("Work email").fill(login.email)
  await page.getByLabel("Password", { exact: true }).fill(login.password)
  await waitForBotCheck(page)
  await page.getByRole("button", { name: "Continue" }).click()
  await page.waitForURL("**/admin/2fa")

  await page.getByText("Can't scan it? Enter a key instead").click()
  const text = await page.locator("details").innerText()
  const secret = text.match(/[A-Z2-7]{4}(?: [A-Z2-7]{1,4})+/)?.[0]
  expect(secret, "setup key on the page").toBeTruthy()
  await page.locator("#code").fill(totp(secret!))

  await expect(page.getByText("I've saved my backup codes")).toBeVisible()
  await page.getByRole("checkbox", { name: "I've saved my backup codes" }).check()
  await page.getByRole("button", { name: "Continue" }).click()
  await page.waitForURL((url) => url.pathname.startsWith("/admin") && !url.pathname.startsWith("/admin/2fa"))
}

/**
 * A paid order from a new customer (a test hook on the backend). With a flag it's held for review;
 * otherwise it's delivered automatically, ending as the outcome says ("unconfirmed", "notfound", "onhold") or delivered.
 */
export async function createPaidOrder(request: APIRequestContext, options: { flag?: string; outcome?: string } = {}): Promise<string> {
  const query = new URLSearchParams(Object.entries(options).filter(([, v]) => v) as [string, string][]).toString()
  const res = await request.post(`${backendHooks.paidOrder}${query ? `?${query}` : ""}`)
  expect(res.ok()).toBeTruthy()
  return ((await res.json()) as { paid: string[] }).paid[0]
}

/** The backend tells admins that delivery stopped without being paused. */
export async function stallDelivery(request: APIRequestContext, reason: "worker_silent" | "orders_refunded", refunded = 1) {
  const res = await request.post(`${backendHooks.deliveryStalled}?reason=${reason}&refunded=${refunded}`)
  expect(res.ok()).toBeTruthy()
}

/** The backend's payment check marks this order paid (test hook standing in for Flutterwave). */
export async function payOrder(request: APIRequestContext, ref: string) {
  const res = await request.post(`${backendHooks.payOrder}?ref=${encodeURIComponent(ref)}`)
  expect(res.ok()).toBeTruthy()
}
