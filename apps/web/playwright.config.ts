import { defineConfig, devices } from '@playwright/test'

const executablePath = process.env.PW_CHROMIUM_PATH
// Set LIVE_URL to run the same tests against a deployed site.
const liveUrl = process.env.LIVE_URL
const local = 'http://localhost:4173/prologue/'
const chromium = executablePath ? { launchOptions: { executablePath } } : {}

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  // The recorded jobs are in India, so the visitor is too, unless a test says otherwise.
  use: { baseURL: liveUrl ?? local, timezoneId: 'Asia/Kolkata' },
  ...(liveUrl ? {} : { webServer: { command: 'node ../../scripts/pages-server.mjs', url: local, reuseExistingServer: !process.env.CI } }),
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...chromium } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'], ...chromium } },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
    { name: 'mobile-webkit', use: devices['iPhone 15'] },
  ],
})
