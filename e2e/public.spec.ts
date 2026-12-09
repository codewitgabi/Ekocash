import { expect, test } from "@playwright/test"

test.describe("public pages", () => {
  for (const [path, heading] of [
    ["/", /./],
    ["/packages", /packages/i],
    ["/how-it-works", /./],
    ["/faq", /./],
    ["/support", /help/i],
    ["/track", /./],
    ["/legal/terms", /./],
  ] as const) {
    test(`${path} loads with a heading and no error page`, async ({ page }) => {
      const response = await page.goto(path)
      expect(response?.status()).toBeLessThan(400)
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading)
      await expect(page.getByText("Something went wrong")).toHaveCount(0)
    })
  }

  test("an unknown page shows the 404 page", async ({ page }) => {
    const response = await page.goto("/no-such-page")
    expect(response?.status()).toBe(404)
  })

  test("buying asks you to log in first", async ({ page }) => {
    await page.goto("/buy/starter")
    await expect(page).toHaveURL(/\/login\?next=%2Fbuy%2Fstarter/)
  })
})
