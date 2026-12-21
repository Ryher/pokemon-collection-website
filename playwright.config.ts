import { defineConfig, devices } from "@playwright/test";

/**
 * E2E tests (Phase 9). Runs against `next dev` so the dev-only styleguide previews are reachable.
 * The full login flow needs E2E_EMAIL / E2E_PASSWORD (a real member account) and is skipped otherwise.
 */
const PORT = 3300;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"], browserName: "chromium" } },
    { name: "desktop", use: { viewport: { width: 1280, height: 900 } } },
  ],
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
