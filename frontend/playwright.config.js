import { defineConfig } from '@playwright/test'

// Uses the locally installed Microsoft Edge (channel: 'msedge') so no Playwright
// browser download is required. Override with PW_CHANNEL=chrome if preferred.
export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5173',
    channel: process.env.PW_CHANNEL || 'msedge',
    headless: true,
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: true,
    timeout: 120_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
})
