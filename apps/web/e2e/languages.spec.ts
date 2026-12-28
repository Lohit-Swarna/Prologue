import AxeBuilder from '@axe-core/playwright'
import { languageNames, languages } from '@prologue/core'
import { expect, test, type Page } from '@playwright/test'

test.beforeEach(({ page }) => page.setDefaultTimeout(8000))
const fits = async (page: Page) => {
  // A colour halfway through a fade is not one that anybody reads.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0)
}

for (const language of languages.filter((l) => l !== 'en')) {
  test(`every page works in ${languageNames[language].english}, on a very small phone too`, async ({ page }) => {
    test.setTimeout(60_000)
    const errors: string[] = []
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    await page.setViewportSize({ width: 320, height: 640 })
    for (const path of ['', 'jobs/', 'profile/', 'saved/', 'practice/', 'privacy/', 'settings/']) {
      await page.goto(`${language}/${path}`)
      await expect(page.locator('html')).toHaveAttribute('lang', language)
      await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
      // A text that is missing shows its key.
      await expect(page.getByRole('main')).not.toContainText(/\b[a-z]+\.[a-z]+[A-Z.]?[a-z]*\b(?<!\.(js|net|com|io|org|ai))/)
      await fits(page)
    }
    expect(errors).toEqual([])
  })
}

test('a page loads only its own language', async ({ page }) => {
  const files: string[] = []
  page.on('request', (r) => { const name = /assets\/(\w\w)(\.pages)?-[^/]+\.js$/.exec(r.url())?.[1]; if (name) files.push(name) })
  await page.goto('ja/practice/')
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
  expect(new Set(files)).toEqual(new Set(['ja']))
})

test('the language can be changed in the settings', async ({ page }) => {
  await page.goto('settings/')
  await page.getByLabel('日本語').click()
  await expect(page).toHaveURL(/\/ja\/settings\/$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja')
  await page.getByLabel('Español').click()
  await expect(page).toHaveURL(/\/es\/settings\/$/)
})

test.describe('someone whose browser prefers Spanish', () => {
  test.use({ locale: 'es-MX' })
  test('is offered it on the English page', async ({ page }) => {
    await page.goto('practice/')
    await page.getByRole('link', { name: 'Español' }).click()
    await expect(page).toHaveURL(/\/es\/practice\/$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
    await expect(page.getByRole('link', { name: 'Español' })).toHaveCount(0)
  })
})

test('an answer in Japanese counts, and stays in the review', async ({ page }) => {
  await page.goto('ja/practice/')
  await page.getByLabel(/日本語で答え/).check()
  const picks = page.getByRole('main').getByRole('combobox')
  await picks.nth(0).selectOption('student')
  await picks.nth(1).selectOption('frontend')
  await page.locator('.button-main').last().click()
  const title = page.getByRole('main').getByRole('heading', { level: 1 })
  await expect(title).toHaveAttribute('lang', 'en')
  // A short interview without skills has two questions. The second gets a long answer, which needs none.
  await page.locator('#answer').fill('短い自己紹介です。')
  await page.locator('.button-main').last().click()
  const answer = '友だち二人と小さな店のページを作りました。私は買い物かごを担当しました。'.repeat(3)
  await page.locator('#answer').fill(answer)
  await page.locator('.button-main').last().click()
  await expect(title).toHaveText('面接はここまでです。')
  await expect(page.getByRole('main')).toContainText(answer)
})
