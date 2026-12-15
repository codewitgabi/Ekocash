import { expect, test } from "@playwright/test"

import { payOrder, SKIP_CUSTOMER, SKIP_PAYMENT, signInCustomer, testEmail, waitForBotCheck } from "./helpers"

test.skip(Boolean(SKIP_CUSTOMER), String(SKIP_CUSTOMER))

test("a new customer logs in, buys a package and sees it paid", async ({ page, request }) => {
  test.skip(Boolean(SKIP_PAYMENT), String(SKIP_PAYMENT))
  const email = testEmail("buyer")
  await signInCustomer(page, request, email, "/buy/starter")
  await expect(page).toHaveURL(/\/buy\/starter/)

  // Username twice, then the confirm screen.
  await page.getByLabel("Your in-game username").fill("e2e_player")
  await page.getByLabel("Type it again").fill("e2e_player")
  await page.getByRole("button", { name: /continue/i }).click()
  await expect(page).toHaveURL(/\/buy\/starter\/confirm/)
  await expect(page.getByText("e2e_player").first()).toBeVisible()
  await page.getByRole("checkbox", { name: /exactly my .* username/ }).check()
  await page.getByRole("button", { name: "Continue to payment" }).click()

  // Checkout, with the server's price.
  await expect(page).toHaveURL(/\/checkout\/EK-[A-Z0-9]{6}/)
  const ref = page.url().match(/EK-[A-Z0-9]{6}/)![0]
  await expect(page.getByText("₦2,500").first()).toBeVisible()

  // Flutterwave confirms the payment (a test hook on the backend), and delivery starts by itself.
  await payOrder(request, ref)
  await page.goto(`/orders/${ref}`)
  await expect(page.getByText(/starting delivery|delivering now|delivered/i).first()).toBeVisible()
})

test("a customer whose delivery is on hold still sees it being delivered", async ({ page, request }) => {
  test.skip(Boolean(SKIP_PAYMENT), String(SKIP_PAYMENT))
  await signInCustomer(page, request, testEmail("onhold"), "/buy/starter")
  await page.getByLabel("Your in-game username").fill("e2e_onhold")
  await page.getByLabel("Type it again").fill("e2e_onhold")
  await page.getByRole("button", { name: /continue/i }).click()
  await page.getByRole("checkbox", { name: /exactly my .* username/ }).check()
  await page.getByRole("button", { name: "Continue to payment" }).click()
  await expect(page).toHaveURL(/\/checkout\/EK-[A-Z0-9]{6}/)
  const ref = page.url().match(/EK-[A-Z0-9]{6}/)![0]

  await payOrder(request, ref)
  await page.goto(`/account/orders`)
  await expect(page.locator("[data-status=DELIVERY_ON_HOLD]").first()).toHaveText("Delivering now")
  await page.goto(`/orders/${ref}`)
  await expect(page.getByRole("heading", { name: "Delivering now" })).toBeVisible()
  await expect(page.getByText(/on hold/i)).toHaveCount(0)
})

test("bank transfer shows a one-time account for the exact amount", async ({ page, request }) => {
  await signInCustomer(page, request, testEmail("transfer"), "/buy/regular")
  await page.getByLabel("Your in-game username").fill("e2e_transfer")
  await page.getByLabel("Type it again").fill("e2e_transfer")
  await page.getByRole("button", { name: /continue/i }).click()
  await page.getByRole("checkbox", { name: /exactly my .* username/ }).check()
  await page.getByRole("button", { name: "Continue to payment" }).click()
  await expect(page).toHaveURL(/\/checkout\/EK-[A-Z0-9]{6}$/)

  await page.getByText("Bank transfer", { exact: true }).click()
  await page.getByRole("button", { name: "Get account details" }).click()
  await expect(page).toHaveURL(/\/checkout\/EK-[A-Z0-9]{6}\/transfer/)
  await expect(page.getByRole("heading", { name: "Send this exact amount" })).toBeVisible()
  await expect(page.getByText("₦6,000").first()).toBeVisible()
  await expect(page.getByText("WEMA BANK")).toBeVisible()
})

test("a wrong login code is refused and counts down the tries", async ({ page }) => {
  await page.goto("/login")
  await page.getByLabel("Email address").fill(testEmail("wrongcode"))
  await waitForBotCheck(page)
  await page.getByRole("button", { name: /continue/i }).click()
  await page.waitForURL("**/login/verify")
  await page.locator("#code").fill("000000")
  await expect(page.getByText(/isn't right\. 4 tries left/)).toBeVisible()
})
