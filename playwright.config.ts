import { defineConfig, devices } from '@playwright/test'

const port = process.env.E2E_PORT ?? '43273'
const url = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // Playwright takes half of the cores by default, which is too slow for the whole suite on the CI runner.
  workers: process.env.CI ? '100%' : undefined,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: url,
  },
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    url,
    reuseExistingServer: false,
  },
})
