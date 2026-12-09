import { createHmac, randomBytes } from "node:crypto"

import { expect, type APIRequestContext, type Page } from "@playwright/test"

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
  if ((await token.count()) === 0) await token.first().waitFor({ state: "attached", timeout: 15_000 }).catch(() => {})
  if ((await token.count()) > 0) await expect(token.first()).not.toHaveValue("", { timeout: 20_000 })
}

/** Signs a customer in with the emailed code (read from the dev helper), finishing first login if asked. */
export async function signInCustomer(page: Page, request: APIRequestContext, email: string, next = "/packages") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`)
  await page.getByLabel("Email address").fill(email)
  await waitForBotCheck(page)
  await page.getByRole("button", { name: /continue/i }).click()
  await page.waitForURL("**/login/verify")

  const res = await request.get(`/api/dev/login-code?email=${encodeURIComponent(email)}`)
  expect(res.ok()).toBeTruthy()
  const { code } = (await res.json()) as { code: string }
  await page.locator("#code").fill(code)

  await page.waitForURL((url) => !url.pathname.startsWith("/login"))
  if (new URL(page.url()).pathname === "/welcome") {
    await page.getByRole("checkbox", { name: "I'm 18 or older" }).check()
    await page.getByRole("checkbox", { name: /terms/i }).check()
    await page.getByRole("button", { name: "Continue" }).click()
    await page.waitForURL((url) => url.pathname !== "/welcome")
  }
}

export type StaffLogin = { email: string; password: string }

export async function createStaff(request: APIRequestContext, role: "admin" | "operator" | "reporting"): Promise<StaffLogin> {
  const res = await request.post(`/api/dev/staff?role=${role}`)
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

/** A paid order straight into the queue (the dev stand-in for Flutterwave's webhook). */
export async function createPaidOrder(request: APIRequestContext, flag?: string): Promise<string> {
  const res = await request.post(`/api/dev/orders?count=1${flag ? `&flag=${flag}` : ""}`)
  expect(res.ok()).toBeTruthy()
  return ((await res.json()) as { paid: string[] }).paid[0]
}
