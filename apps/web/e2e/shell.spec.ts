import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => { throw error })
  page.on('console', (message) => {
    if (/Content.Security.Policy|hydrat/i.test(message.text())) throw new Error(message.text())
  })
})

for (const site of ['', 'staging/']) {
  test.describe(site || 'production', () => {
    test('home is prerendered', async ({ request }) => {
      const html = await (await request.get(site || './')).text()
      expect(html).toContain('Find what’s next.</h1>')
      expect(html.includes('content="noindex"')).toBe(site === 'staging/')
    })

    test('deep links and refresh keep the page', async ({ page, baseURL }) => {
      for (const [path, heading] of [['settings/', 'Settings'], ['hi/settings/', 'सेटिंग'], ['privacy/', 'Privacy'], ['profile/', 'Let’s find what fits.'], ['practice/', 'Say it here first.'], ['nope/', 'This page does not exist']] as const) {
        expect((await page.goto(`${site}${path}`))?.status()).toBe(path === 'nope/' ? 404 : 200)
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
        await page.reload()
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
        expect(page.url()).toBe(`${baseURL}${site}${path}`)
      }
    })

    test('badge shows only on staging', async ({ page }) => {
      await page.goto(site || './')
      await expect(page.getByText('Staging copy')).toHaveCount(site ? 1 : 0)
    })
  })
}

test('theme is kept, and not shared between environments', async ({ page }) => {
  await page.goto('settings/')
  await page.getByLabel('Dark').check()
  await page.reload()
  await expect(page.getByLabel('Dark')).toBeChecked()
  await page.goto('staging/settings/')
  await expect(page.getByLabel('Same as my device')).toBeChecked()
})

test('language changes the address and the page', async ({ page }) => {
  await page.goto('settings/')
  await page.getByLabel('हिन्दी').click()
  await expect(page).toHaveURL(/\/hi\/settings\/$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
})

for (const scheme of ['light', 'dark'] as const) {
  test(`no accessibility violations or overflow, ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await page.setViewportSize({ width: 320, height: 700 })
    for (const path of ['./', 'profile/', 'saved/', 'practice/', 'privacy/', 'settings/', 'hi/', 'nope/', 'staging/', './?q=zzz']) {
      await page.goto(path)
      await page.getByRole('heading', { level: 1 }).waitFor()
      expect((await new AxeBuilder({ page }).analyze()).violations, path).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320)
    }
  })
}
