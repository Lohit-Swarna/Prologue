import { defineConfig, devices } from '@playwright/test'

const executablePath = process.env.PW_CHROMIUM_PATH
const chromium = executablePath ? { launchOptions: { executablePath } } : {}

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173/prologue/' },
  webServer: { command: 'node ../../scripts/pages-server.mjs', url: 'http://localhost:4173/prologue/', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...chromium } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'], ...chromium } },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
    { name: 'mobile-webkit', use: devices['iPhone 15'] },
  ],
})
