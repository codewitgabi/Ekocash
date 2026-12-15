import type { FullConfig } from "@playwright/test"

/**
 * In development each page compiles on its first visit, which can take most
 * of a test's time. Visit the pages the tests use once, up front. Signed-out
 * visits still compile the page before redirecting.
 */
const PAGES = [
  "/",
  "/packages",
  "/login",
  "/login/verify",
  "/welcome",
  "/buy/starter",
  "/checkout/EK-AAAAAA",
  "/checkout/EK-AAAAAA/transfer",
  "/checkout/EK-AAAAAA/return",
  "/account",
  "/account/orders",
  "/account/usernames",
  "/orders/EK-AAAAAA",
  "/admin/login",
  "/admin/2fa",
  "/admin",
  "/admin/deliveries",
  "/admin/deliveries/popups",
  "/admin/orders",
  "/admin/orders/EK-AAAAAA",
  "/admin/review",
  "/admin/reports",
  "/admin/settings",
]

export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL!
  for (const path of PAGES) {
    await fetch(new URL(path, baseURL), { redirect: "manual" }).catch(() => {})
  }
}
