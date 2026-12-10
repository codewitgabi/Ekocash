import { defineConfig, devices } from "@playwright/test"

/**
 * End-to-end tests. They start their own dev server on :3100 (build folder
 * .next-e2e) so they don't touch yours, using Cloudflare's published
 * Turnstile test keys, which always pass.
 *
 * The app talks to a mock of the sign-in API (e2e/mock-backend.mjs, on
 * :3999) that follows auth.md, ORDERS_API_HANDOFF.md and OPERATIONS_API_HANDOFF.md. To test against the real backend instead, set
 * E2E_BACKEND_URL and E2E_BACKEND_KEY, plus the test hooks in e2e/helpers.ts.
 *
 *   pnpm test:e2e
 *
 * Tests share that server's in-memory data, so they run one at a time.
 */
const PORT = 3100
const baseURL = `http://localhost:${PORT}`

const MOCK_PORT = 3999
const useMock = !process.env.E2E_BACKEND_URL
const backendUrl = process.env.E2E_BACKEND_URL ?? `http://localhost:${MOCK_PORT}`
if (useMock) {
  // The mock's test hooks, read by e2e/helpers.ts.
  process.env.E2E_LOGIN_CODE_URL ??= `${backendUrl}/hooks/login-code`
  process.env.E2E_CREATE_STAFF_URL ??= `${backendUrl}/hooks/staff`
  process.env.E2E_PAY_ORDER_URL ??= `${backendUrl}/hooks/pay`
  process.env.E2E_PAID_ORDER_URL ??= `${backendUrl}/hooks/paid-order`
}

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
  webServer: [
    ...(useMock
      ? [
          {
            command: "node e2e/mock-backend.mjs",
            url: `${backendUrl}/health`,
            reuseExistingServer: !process.env.CI,
            timeout: 30_000,
            env: { MOCK_BACKEND_PORT: String(MOCK_PORT) },
          },
        ]
      : []),
    {
      command: `pnpm exec next dev --port ${PORT}`,
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      env: {
        NEXT_DIST_DIR: ".next-e2e",
        BACKEND_API_URL: backendUrl,
        BACKEND_API_KEY: process.env.E2E_BACKEND_KEY ?? "",
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: TURNSTILE_TEST_SITE_KEY,
        TURNSTILE_SECRET_KEY: TURNSTILE_TEST_SECRET,
        MAINTENANCE_MODE: "",
      },
    },
  ],
})
