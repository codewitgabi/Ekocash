import { defineConfig, devices } from "@playwright/test"

/**
 * End-to-end tests. They start their own dev server on :3100 (build folder
 * .next-e2e) so they don't touch yours, using Cloudflare's published
 * Turnstile test keys, which always pass, and no login-code webhook, so codes
 * are read from the local-only /api/dev helpers (404 in production).
 *
 *   pnpm test:e2e
 *
 * Tests share that server's in-memory data, so they run one at a time.
 */
const PORT = 3100
const baseURL = `http://localhost:${PORT}`

// https://developers.cloudflare.com/turnstile/troubleshooting/testing/
const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA"
const TURNSTILE_TEST_SECRET = "1x0000000000000000000000000000000AA"

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 180_000,
  // Generous: a page or server action compiles on first use in development.
  expect: { timeout: 45_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chrome",
      // Locally, the installed Chrome; in CI, Playwright's own Chromium.
      use: { ...devices["Desktop Chrome"], channel: process.env.CI ? undefined : "chrome" },
    },
  ],
  webServer: {
    command: `pnpm exec next dev --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    env: {
      NEXT_DIST_DIR: ".next-e2e",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: TURNSTILE_TEST_SITE_KEY,
      TURNSTILE_SECRET_KEY: TURNSTILE_TEST_SECRET,
      LOGIN_CODE_WEBHOOK_URL: "",
      STAFF_SEED_EMAIL: "",
      MAINTENANCE_MODE: "",
    },
  },
})
