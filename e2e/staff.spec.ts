import { expect, test } from "@playwright/test"

import { SKIP_STAFF, createPaidOrder, createStaff, signInNewStaff } from "./helpers"

test.skip(Boolean(SKIP_STAFF), String(SKIP_STAFF))

test("a new operator sets up two-step sign-in and only reaches their pages", async ({ page, request }) => {
  await signInNewStaff(page, await createStaff(request, "operator"))
  await expect(page).toHaveURL(/\/admin\/queue$/)
  await expect(page.getByRole("heading", { name: "Delivery queue" })).toBeVisible()

  // Admin-only pages send them back to their own home.
  await page.goto("/admin/settings")
  await expect(page).toHaveURL(/\/admin\/queue$/)
  await expect(page.getByRole("link", { name: "Settings" })).toHaveCount(0)
})

test("an operator claims a paid order and delivers it with proof", async ({ page, request }) => {
  await signInNewStaff(page, await createStaff(request, "operator"))
  const ref = await createPaidOrder(request)

  await page.goto("/admin/queue")
  const row = page.getByRole("listitem").filter({ hasText: ref })
  await expect(row).toBeVisible()
  await row.getByRole("button", { name: "Claim" }).click()

  // The panel shows the amount to send; send exactly that.
  const panel = page.locator("section", { hasText: "Now delivering" })
  await expect(panel.getByText(ref)).toBeVisible()
  const units = (await panel.getByText("Game Naira to send").locator("..").first().innerText()).match(/\d[\d,]*/)![0].replace(/,/g, "")
  await page.getByLabel("In-game transaction ID").fill("TXN-E2E-1")
  await page.getByLabel("Game Naira you sent").fill(units)
  await page.getByRole("button", { name: "Mark delivered" }).click()
  await expect(page.getByText("Marked delivered")).toBeVisible()

  await page.goto(`/admin/orders/${ref}`)
  await expect(page.getByText("TXN-E2E-1")).toBeVisible()
})

test("an admin approves an order held for review", async ({ page, request }) => {
  await signInNewStaff(page, await createStaff(request, "admin"))
  const ref = await createPaidOrder(request, "underpaid")

  await page.goto("/admin/review")
  const card = page.getByRole("article").filter({ hasText: ref })
  await expect(card.getByText("Paid less than the total")).toBeVisible()
  await card.getByRole("button", { name: "Approve" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Approve" }).click()
  await expect(page.getByText("Approved. It's in the queue")).toBeVisible()
  await expect(page.getByRole("article").filter({ hasText: ref })).toHaveCount(0)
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
  await card.getByRole("button", { name: "Mark resolved" }).click()
  const dialog = page.getByRole("alertdialog")
  await dialog.getByLabel("What you found and what you did").fill("Customer paid ₦350 extra by mistake; returned it from Flutterwave.")
  await dialog.getByRole("button", { name: "Mark resolved" }).click()
  await expect(page.getByText("Marked resolved")).toBeVisible()
  await expect(page.getByRole("article").filter({ hasText: "EK-RECON2" })).toHaveCount(0)

  await page.getByRole("link", { name: /Resolved/ }).click()
  await expect(page.getByText("returned it from Flutterwave")).toBeVisible()
})

test("an operator with the console open is told about a new order at once", async ({ page, request }) => {
  await signInNewStaff(page, await createStaff(request, "operator"))
  const connected = page.waitForResponse((res) => res.url().includes("/admin/events") && res.status() === 200)
  await page.goto("/admin/queue")
  await connected

  const ref = await createPaidOrder(request)
  const alert = page.locator("[data-slot=toast]").filter({ hasText: "New order to deliver" })
  await expect(alert).toContainText(ref)
  // The queue refreshes itself: no reload.
  await expect(page.getByRole("listitem").filter({ hasText: ref })).toBeVisible()

  // Notifications for when the console is closed are turned on from the queue (or the staff menu).
  await page.getByRole("button", { name: "Notifications" }).click()
  const settings = page.getByRole("dialog").filter({ hasText: "On this device" })
  await expect(settings.getByRole("heading", { name: "On this device" })).toBeVisible()
  await expect(settings.getByRole("button", { name: "Turn on" })).toBeVisible()
})

test("an admin is told when an operator can't deliver, and the alert opens the order", async ({ page, browser, request }) => {
  await signInNewStaff(page, await createStaff(request, "admin"))
  const ref = await createPaidOrder(request)
  const connected = page.waitForResponse((res) => res.url().includes("/admin/events") && res.status() === 200)
  await page.goto("/admin/queue")
  await connected

  // An operator, on their own device, claims it and can't deliver.
  const operator = await browser.newContext()
  const op = await operator.newPage()
  await signInNewStaff(op, await createStaff(request, "operator"))
  await op.getByRole("listitem").filter({ hasText: ref }).getByRole("button", { name: "Claim" }).click()
  await op.getByRole("button", { name: /^Fail/ }).click()
  const dialog = op.getByRole("dialog").filter({ hasText: "Mark delivery failed" })
  await dialog.getByLabel("What went wrong?").selectOption("username_not_found")
  await dialog.getByRole("button", { name: "Mark failed" }).click()

  // The alert stays up for 15 seconds, so look for it before anything slower.
  const alert = page.locator("[data-slot=toast]").filter({ hasText: "Delivery failed" })
  await expect(alert).toContainText(`${ref} · username not found`)
  await alert.locator("[data-slot=toast-action]", { hasText: "Open" }).click()
  await expect(page).toHaveURL(new RegExp(`/admin/orders/${ref}$`))
  await operator.close()
})
