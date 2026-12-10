import { expect, test } from "@playwright/test"

import { SKIP_CUSTOMER, signInCustomer, testEmail, waitForBotCheck } from "./helpers"

test.skip(Boolean(SKIP_CUSTOMER), String(SKIP_CUSTOMER))

test("a new customer logs in, buys a package and sees it paid", async ({ page, request }) => {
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

  // Flutterwave confirms the payment (dev stand-in); the order page picks it up.
  const paid = await request.post(`/api/dev/orders?pay=${ref}`)
  expect(paid.ok()).toBeTruthy()
  await page.goto(`/orders/${ref}`)
  await expect(page.getByText(/in queue|paid/i).first()).toBeVisible()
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
