import { expect, test } from "@playwright/test"

import { SKIP_STAFF, SKIP_STALLED, createPaidOrder, createStaff, signInCustomer, signInNewStaff, stallDelivery, testEmail } from "./helpers"

test.skip(Boolean(SKIP_STAFF), String(SKIP_STAFF))

test("an admin decides on a delivery the game didn't confirm", async ({ page, request }) => {
  await signInNewStaff(page, await createStaff(request, "admin"))
  const ref = await createPaidOrder(request, { outcome: "unconfirmed" })

  await page.goto("/admin/deliveries")
  await expect(page.getByRole("heading", { name: "Deliveries" })).toBeVisible()
  const row = page.getByRole("row").filter({ hasText: ref })
  await expect(row).toBeVisible({ timeout: 20_000 })
  await row.getByRole("button", { name: "Resolve" }).click()

  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("In-game transaction reference").fill("LL-E2E-1")
  await dialog.getByRole("button", { name: "Continue" }).click()
  await dialog.getByRole("button", { name: "Mark delivered" }).click()
  await expect(page.locator("[data-slot=toast]").filter({ hasText: "Marked delivered" })).toBeVisible()
  await expect(page.getByRole("row").filter({ hasText: ref })).toHaveCount(0)

  await page.goto(`/admin/orders/${ref}`)
  await expect(page.getByText("LL-E2E-1").first()).toBeVisible()
})

test("an admin retries one order that's on hold and refunds another", async ({ page, request }) => {
  await signInNewStaff(page, await createStaff(request, "admin"))
  const retried = await createPaidOrder(request, { outcome: "onhold" })
  const refunded = await createPaidOrder(request, { outcome: "onhold" })

  await page.goto("/admin/deliveries?tab=on_hold")
  const row = page.getByRole("row").filter({ hasText: retried })
  await expect(row).toBeVisible({ timeout: 20_000 })
  await row.getByRole("button", { name: retried }).click()

  // The drawer shows what the game looked like, then sends it again.
  const drawer = page.getByRole("dialog").filter({ hasText: retried })
  await drawer.getByRole("button", { name: "Show screenshot" }).first().click()
  const screenshot = drawer.getByRole("img", { name: "The game when send 1 failed" })
  await expect.poll(() => screenshot.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await drawer.getByRole("button", { name: "Retry delivery" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Retry delivery" }).click()
  await expect(page.locator("[data-slot=toast]").filter({ hasText: "Retrying delivery" })).toBeVisible()
  await page.goto("/admin/deliveries?tab=delivered")
  await expect(page.getByRole("row").filter({ hasText: retried })).toBeVisible()

  await page.goto(`/admin/orders/${refunded}`)
  await expect(page.getByText("Delivery on hold").first()).toBeVisible()
  await page.getByRole("button", { name: "Refund" }).click()
  const refund = page.getByRole("alertdialog")
  await refund.getByLabel("Why are you refunding?").fill("The game is down tonight")
  await refund.getByRole("button", { name: /^Refund/ }).click()
  await expect(page.getByText("Refund started")).toBeVisible()
  await expect(page.getByText("Refund in progress").first()).toBeVisible()
})

test("an admin makes a rule from a pop-up, fixes a refused step, and turns it off", async ({ page, request }) => {
  await signInNewStaff(page, await createStaff(request, "admin"))
  await page.goto("/admin/deliveries/popups")
  const card = page.getByRole("article").filter({ hasText: "Weekend tournament" })
  await card.getByRole("button", { name: "Make a rule" }).click()

  const dialog = page.getByRole("dialog")
  await expect(dialog.getByLabel("Name")).toHaveValue("weekend_tournament")
  await expect(dialog.getByLabel("It says any of these")).toHaveValue("Weekend tournament")
  const steps = dialog.getByLabel("Steps, in order")
  await expect(steps).toHaveValue("button:Not now")
  await steps.fill("button:Send money")
  await dialog.getByRole("button", { name: "Save rule" }).click()
  await expect(dialog.getByText("The bot never presses 'Send money'.")).toBeVisible()
  await steps.fill("button:Not now")
  await dialog.getByRole("button", { name: "Save rule" }).click()
  await expect(page.getByText("Rule saved")).toBeVisible()

  await page.getByRole("link", { name: /Rules/ }).click()
  const rule = page.getByRole("article").filter({ hasText: "weekend_tournament" })
  await expect(rule.getByText("Press “Not now”")).toBeVisible()
  await rule.getByRole("switch").click()
  await expect(page.getByText("Rule turned off")).toBeVisible()
  await expect(rule.getByRole("switch")).not.toBeChecked()
})

test("an admin pauses delivery and resumes it with a reason", async ({ page, request }) => {
  await signInNewStaff(page, await createStaff(request, "admin"))
  await page.goto("/admin/deliveries")

  await page.getByRole("button", { name: "Pause delivery" }).click()
  const pause = page.getByRole("alertdialog")
  await pause.getByLabel("Reason (optional)").fill("Game maintenance")
  await pause.getByRole("button", { name: "Pause delivery" }).click()
  await expect(page.getByText("Delivery paused").first()).toBeVisible()

  // Customers see it too, within the status cache's 15 seconds.
  const shop = await page.context().newPage()
  await expect(async () => {
    await shop.goto("/")
    await expect(shop.getByText("Delivery is paused for a moment").first()).toBeVisible({ timeout: 2_000 })
  }).toPass({ timeout: 30_000 })
  await shop.close()

  await page.getByRole("button", { name: "Resume delivery" }).click()
  const resume = page.getByRole("alertdialog")
  await resume.getByLabel("Why is it safe to resume?").fill("Maintenance finished at 10pm")
  await resume.getByRole("button", { name: "Resume delivery" }).click()
  await expect(page.getByText("Delivery resumed")).toBeVisible()
  await expect(page.getByRole("button", { name: "Pause delivery" })).toBeVisible()
})

// Delivery is shared state: never leave it paused for the tests after this one.
test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status === testInfo.expectedStatus || !testInfo.title.includes("pauses delivery")) return
  await page.goto("/admin/deliveries")
  const resume = page.getByRole("button", { name: "Resume delivery" })
  if (!(await resume.isVisible())) return
  await resume.click()
  await page.getByRole("alertdialog").getByLabel("Why is it safe to resume?").fill("Resetting after a failed test")
  await page.getByRole("alertdialog").getByRole("button", { name: "Resume delivery" }).click()
  await expect(page.getByRole("button", { name: "Pause delivery" })).toBeVisible()
})

test("an admin approves an order held for review", async ({ page, request }) => {
  await signInNewStaff(page, await createStaff(request, "admin"))
  const ref = await createPaidOrder(request, { flag: "underpaid" })

  await page.goto("/admin/review")
  const card = page.getByRole("article").filter({ hasText: ref })
  await expect(card.getByText("Paid less than the total")).toBeVisible()
  await card.getByRole("button", { name: "Approve" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Approve" }).click()
  await expect(page.getByText("Approved. It's being delivered automatically")).toBeVisible()
  await expect(page.getByRole("article").filter({ hasText: ref })).toHaveCount(0)
})

test("an admin sets the cedi rate and cedi caps, and the shop shows cedi prices", async ({ page, request }) => {
  await signInNewStaff(page, await createStaff(request, "admin"))
  await page.goto("/admin/settings?tab=limits")
  const rate = page.getByLabel("Rate")

  await rate.fill("abc")
  await page.getByRole("button", { name: "Save limits" }).click()
  await expect(page.getByText("Enter how many naira one cedi buys, like 110 or 110.5.")).toBeVisible()
  await expect(rate).toHaveValue("abc")

  // A decimal comma would otherwise read as 1105 naira per cedi.
  await rate.fill("110,5")
  await page.getByRole("button", { name: "Save limits" }).click()
  await expect(page.getByText("Use a full stop for decimals in the cedi rate, like 110.5.")).toBeVisible()

  // Cedi caps keep their own order: first order ≤ any order.
  await rate.fill("100")
  await page.locator("#settings-firstOrderMaxGhs").fill("500")
  await page.locator("#settings-perOrderMaxGhs").fill("400")
  await page.getByRole("button", { name: "Save limits" }).click()
  await expect(page.getByText("The first-order cap can't be higher than the per-order cap.")).toBeVisible()

  await page.locator("#settings-firstOrderMaxGhs").fill("")
  await page.getByRole("button", { name: "Save limits" }).click()
  await expect(page.getByText("Limits saved")).toBeVisible()
  await page.goto("/packages")
  await expect(page.getByText("or GH₵60.00").first()).toBeVisible()
  await expect(page.getByText("Up to GH₵400.00 per order on cedi orders")).toBeVisible()

  // Back to the starting rate, with no cedi caps, for the tests after this one.
  await page.goto("/admin/settings?tab=limits")
  await page.getByLabel("Rate").fill("110")
  await page.locator("#settings-perOrderMaxGhs").fill("")
  await page.getByRole("button", { name: "Save limits" }).click()
  await expect(page.getByText("Limits saved")).toBeVisible()
})

test("a customer over the naira cap can still pay in cedis", async ({ browser, page, request }) => {
  await signInNewStaff(page, await createStaff(request, "admin"))
  await page.goto("/admin/settings?tab=limits")
  await page.locator("#settings-perOrderMax").fill("5,000")
  await page.getByRole("button", { name: "Save limits" }).click()
  await expect(page.getByText("Limits saved")).toBeVisible()

  try {
    const customer = await browser.newPage()
    await signInCustomer(customer, request, testEmail("capped"), "/buy/regular")
    await expect(
      customer.getByText("Each order is capped at ₦5,000. Pick a smaller package. You can still pay in cedis on the next step.")
    ).toBeVisible()
    await customer.getByLabel("Your in-game username").fill("e2e_capped")
    await customer.getByLabel("Type it again").fill("e2e_capped")
    await customer.getByRole("button", { name: /continue/i }).click()

    // Checkout starts on the currency that's still open.
    await expect(customer.getByRole("radio", { name: /Cedis/ })).toBeChecked()
    await customer.getByRole("checkbox", { name: /exactly my .* username/ }).check()
    await customer.getByRole("button", { name: "Continue to payment" }).click()
    await expect(customer.getByRole("button", { name: "Pay GH₵55.00" })).toBeVisible()
    await customer.close()
  } finally {
    await page.goto("/admin/settings?tab=limits")
    await page.locator("#settings-perOrderMax").fill("")
    await page.getByRole("button", { name: "Save limits" }).click()
    await expect(page.getByText("Limits saved")).toBeVisible()
  }
})

test("reporting staff land on reports and can't open orders", async ({ page, request }) => {
  await signInNewStaff(page, await createStaff(request, "reporting"))
  await expect(page).toHaveURL(/\/admin\/reports/)
  await expect(page.getByRole("heading", { name: "Reports" })).toBeVisible()

  // The first visit compiles the page in development, so allow it time.
  await page.goto("/admin/orders")
  await page.waitForURL(/\/admin\/reports/, { timeout: 60_000 })
})

test("an admin resolves a payment the nightly check couldn't match", async ({ page, request }) => {
  await signInNewStaff(page, await createStaff(request, "admin"))

  await page.goto("/admin/reconciliation")
  await expect(page.getByRole("heading", { name: "Reconciliation" })).toBeVisible()
  const card = page.getByRole("article").filter({ hasText: "EK-RECON2" })
  await expect(card.getByText("Amounts differ")).toBeVisible()
  // Each run's Flutterwave total is split by currency.
  await expect(page.getByText("₦731,500 · GH₵550.00").first()).toBeVisible()
  await card.getByRole("button", { name: "Mark resolved" }).click()
  const dialog = page.getByRole("alertdialog")
  await dialog.getByLabel("What you found and what you did").fill("Customer paid ₦350 extra by mistake; returned it from Flutterwave.")
  await dialog.getByRole("button", { name: "Mark resolved" }).click()
  await expect(page.getByText("Marked resolved")).toBeVisible()
  await expect(page.getByRole("article").filter({ hasText: "EK-RECON2" })).toHaveCount(0)

  await page.getByRole("link", { name: /Resolved/ }).click()
  await expect(page.getByText("returned it from Flutterwave")).toBeVisible()
})

test("a payment in the wrong currency shows in its own currency next to the order's", async ({ page, request }) => {
  await signInNewStaff(page, await createStaff(request, "admin"))
  const ref = await createPaidOrder(request, { flag: "wrong_currency" })

  await page.goto(`/admin/orders/${ref}`)
  await expect(page.getByText("US$45.00")).toBeVisible()
  await expect(page.getByText(/· the order is in NGN, for ₦[\d,]+/)).toBeVisible()
})

test("an admin with the console open is told about an unconfirmed delivery, and the alert opens Deliveries", async ({ page, request }) => {
  await signInNewStaff(page, await createStaff(request, "admin"))
  const connected = page.waitForResponse((res) => res.url().includes("/admin/events") && res.status() === 200)
  await page.goto("/admin")
  await connected

  const ref = await createPaidOrder(request, { outcome: "unconfirmed" })
  // The alert stays up for 15 seconds, so look for it before anything slower.
  const alert = page.locator("[data-slot=toast]").filter({ hasText: "Delivery unconfirmed" })
  await expect(alert).toContainText(ref)
  await alert.locator("[data-slot=toast-action]", { hasText: "Open" }).click()
  await expect(page).toHaveURL(/\/admin\/deliveries/)
  await expect(page.getByRole("row").filter({ hasText: ref })).toBeVisible()

  // Notifications for when the console is closed are turned on from Deliveries (or the staff menu).
  await page.getByRole("button", { name: "Notifications" }).click()
  const settings = page.getByRole("dialog").filter({ hasText: "On this device" })
  await expect(settings.getByRole("heading", { name: "On this device" })).toBeVisible()
  await expect(settings.getByRole("button", { name: "Turn on" })).toBeVisible()
})

test("alerts that delivery stalled stay up, don't stack, and open the orders affected", async ({ page, request }) => {
  test.skip(Boolean(SKIP_STALLED), String(SKIP_STALLED))
  await signInNewStaff(page, await createStaff(request, "admin"))
  const connected = page.waitForResponse((res) => res.url().includes("/admin/events") && res.status() === 200)
  await page.goto("/admin")
  await connected

  await stallDelivery(request, "worker_silent")
  const quiet = page.locator("[data-slot=toast]").filter({ hasText: "Delivery has gone quiet" })
  await expect(quiet).toContainText(/Last reached the game .+ [ap]m/)
  await stallDelivery(request, "orders_refunded", 1)
  const refunded = page.locator("[data-slot=toast]").filter({ hasText: "refunded without being delivered" })
  await expect(refunded).toContainText("1 order refunded")
  await stallDelivery(request, "orders_refunded", 3)
  await expect(refunded).toContainText("3 orders refunded")
  await expect(refunded).toHaveCount(1)

  // Other alerts close after 15 seconds; these wait for someone.
  await page.waitForTimeout(17_000)
  await expect(quiet).toBeVisible()
  await refunded.locator("[data-slot=toast-action]").click()
  await expect(page).toHaveURL(/\/admin\/deliveries\?tab=failed/)
  await expect(refunded).toHaveCount(0)
})
