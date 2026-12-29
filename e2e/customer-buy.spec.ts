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

test("a Ghanaian customer pays in cedis, with mobile money and no bank transfer", async ({ page, request }) => {
  test.skip(Boolean(SKIP_PAYMENT), String(SKIP_PAYMENT))
  await signInCustomer(page, request, testEmail("ghana"), "/buy/regular", "Ghana")
  await expect(page.getByText("GH₵55.00").first()).toBeVisible()
  await expect(page.getByLabel("Phone number")).toHaveAttribute("placeholder", "024 123 4567")
  await page.getByLabel("Your in-game username").fill("e2e_ghana")
  await page.getByLabel("Type it again").fill("e2e_ghana")
  await page.getByRole("button", { name: /continue/i }).click()

  // The confirm step starts on cedis; naira is still there.
  await expect(page.getByRole("radio", { name: /Cedis/ })).toBeChecked()
  await expect(page.getByRole("radio", { name: /Naira/ })).not.toBeChecked()
  await page.getByRole("checkbox", { name: /exactly my .* username/ }).check()
  await page.getByRole("button", { name: "Continue to payment" }).click()

  await expect(page).toHaveURL(/\/checkout\/EK-[A-Z0-9]{6}$/)
  const ref = page.url().match(/EK-[A-Z0-9]{6}/)![0]
  await expect(page.getByText("Mobile money or card")).toBeVisible()
  await expect(page.getByText("Bank transfer", { exact: true })).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Pay GH₵55.00" })).toBeVisible()

  await payOrder(request, ref)
  await page.goto(`/orders/${ref}`)
  await expect(page.getByText("GH₵55.00").first()).toBeVisible()
  await expect(page.getByText("Mobile money")).toBeVisible()
})

test("a Nigerian customer can switch to cedis and change their country", async ({ page, request }) => {
  await signInCustomer(page, request, testEmail("switch"), "/buy/regular")
  await expect(page.getByText("₦6,000").first()).toBeVisible()
  await page.getByLabel("Your in-game username").fill("e2e_switch")
  await page.getByLabel("Type it again").fill("e2e_switch")
  await page.getByRole("button", { name: /continue/i }).click()

  await expect(page.getByRole("radio", { name: /Naira/ })).toBeChecked()
  await page.getByRole("radio", { name: /Cedis/ }).check()
  await page.getByRole("checkbox", { name: /exactly my .* username/ }).check()
  await page.getByRole("button", { name: "Continue to payment" }).click()
  await expect(page).toHaveURL(/\/checkout\/EK-[A-Z0-9]{6}$/)
  await expect(page.getByRole("button", { name: "Pay GH₵55.00" })).toBeVisible()

  await page.goto("/account/profile")
  await expect(page.getByRole("radio", { name: "Nigeria" })).toBeChecked()
  await page.getByRole("radio", { name: "Ghana" }).check()
  const contact = page.locator("form").filter({ hasText: "Country" })
  await contact.getByLabel("Phone number").fill("024 123 4567")
  await contact.getByRole("button", { name: "Save changes" }).click()
  await expect(page.getByText("Contact details saved")).toBeVisible()
  await page.reload()
  await expect(page.getByRole("radio", { name: "Ghana" })).toBeChecked()
  await expect(page.getByLabel("Phone number")).toHaveValue("0241234567")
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
