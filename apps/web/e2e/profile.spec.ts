import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

test.skip(!!process.env.LIVE_URL, 'These need the recorded jobs')
test.beforeEach(({ page }) => page.clock.setFixedTime('2026-12-25T18:00:00Z'))

const file = (name: string) => new URL(`./files/${name}`, import.meta.url).pathname
const button = (page: Page, name: string) => page.getByRole('main').getByRole('button', { name, exact: true })
/** Taps the visible chip, once the page has stopped moving, as a person would. */
async function tick(page: Page, name: string) {
  const box = page.getByRole('checkbox', { name, exact: true }).first()
  await page.locator('label').filter({ has: page.getByRole('checkbox', { name, exact: true }) }).first().click()
  await expect(box).toBeChecked()
}
async function addCv(page: Page, name: string) {
  await page.goto('profile/')
  await page.locator('input[type=file]').setInputFiles(file(name))
}
/** Accepts what the CV showed, and says where to work. */
async function finish(page: Page) {
  await button(page, 'That’s right').click()
  await expect(page.getByRole('heading', { name: 'What kind of work do you want?' })).toBeFocused()
  await button(page, 'That’s right').click()
  await button(page, 'Continue').click()
  await tick(page, 'Anywhere in the country')
  await button(page, 'Continue').click()
  await expect(page.getByRole('link', { name: 'Browse all jobs' })).toBeVisible()
}
const setUpByHand = async (page: Page, stage: string, role: string, skill: string) => {
  await page.goto('profile/')
  await button(page, 'I’ll pick my skills').click()
  await button(page, stage).click()
  await button(page, role).click()
  await tick(page, skill)
  await button(page, 'Continue').click()
  await button(page, 'Continue').click()
  await expect(page.getByRole('link', { name: 'Browse all jobs' })).toBeVisible()
}

test('a student and a senior engineer get different results', async ({ page }) => {
  await addCv(page, 'student.pdf')
  await expect(button(page, 'Student')).toHaveAttribute('aria-pressed', 'true')
  await finish(page)
  await page.goto('./?sort=match')
  await expect(page.getByRole('radio', { name: 'Best match' })).toBeChecked()
  const senior = page.locator('main li').filter({ hasText: '7+ years' })
  expect(await senior.count()).toBeGreaterThan(0)
  await expect(senior.filter({ hasText: /Good fit|Possible fit/ })).toHaveCount(0)

  await page.goto('settings/')
  await page.getByRole('button', { name: 'Delete everything' }).click()
  await page.getByRole('button', { name: 'Yes, delete it all' }).click()
  await expect(page.getByText('Everything is deleted.')).toBeVisible()

  await addCv(page, 'senior.docx')
  await expect(button(page, '7+ years')).toHaveAttribute('aria-pressed', 'true')
  await finish(page)
  await page.goto('./?sort=match')
  await expect(senior.filter({ hasText: /Good fit|Possible fit/ }).first()).toBeVisible()
  await expect(page.locator('main li').filter({ hasText: 'Internship' }).filter({ hasText: /Good fit|Possible fit/ })).toHaveCount(0)
})

test('nothing from a CV leaves the browser', async ({ page }) => {
  const sent: string[] = []
  page.on('request', (r) => { sent.push(`${r.method()} ${r.url()} ${JSON.stringify(r.headers())} ${r.postData() ?? ''}`) })
  page.on('websocket', (s) => { sent.push(`SOCKET ${s.url()}`) })
  await addCv(page, 'student.pdf')
  await finish(page)
  await expect(page.getByText('student.pdf')).toBeVisible()
  await page.goto('./?sort=match')
  await page.locator('main h3 a').first().click()
  await expect(page.getByText('From the job post')).toBeVisible()
  expect(sent.length).toBeGreaterThan(5)
  const markers = /meera|example\.com|mess menu|bus tracker|student\.pdf|hackathon/i
  expect(sent.filter((r) => markers.test(decodeURIComponent(r)) || !r.startsWith('GET ') || !r.includes('localhost'))).toEqual([])
})

for (const [name, message] of [
  ['scanned.pdf', 'looks like a scan'], ['encrypted.pdf', 'has a password'], ['blank.pdf', 'almost no text'], ['broken.pdf', 'could not open'],
] as const) {
  test(`explains a problem with ${name}, and offers a way on`, async ({ page }) => {
    await addCv(page, name)
    await expect(page.getByRole('alert')).toContainText(message)
    await button(page, 'Type it instead').click()
    await expect(page.getByRole('heading', { name: 'Where are you in your career?' })).toBeFocused()
  })
}

test('refuses wrong and oversized files', async ({ page }) => {
  await page.goto('profile/')
  await page.locator('input[type=file]').setInputFiles({ name: 'cv.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not really a PDF') })
  await expect(page.getByRole('alert')).toContainText('only read PDF and Word')
  await page.locator('input[type=file]').setInputFiles({ name: 'cv.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(10 * 1024 * 1024 + 1) })
  await expect(page.getByRole('alert')).toContainText('over 10 MB')
})

test('says so when the CV reader cannot load', async ({ page }) => {
  await page.goto('profile/')
  await page.route('**/assets/cv-file-*.js', (route) => route.abort())
  await page.locator('input[type=file]').setInputFiles(file('student.pdf'))
  await expect(page.getByRole('alert')).toContainText('did not load')
})

test('set-up by hand survives a refresh at every step, and explains each job', async ({ page }) => {
  await page.goto('profile/')
  await button(page, 'I’ll pick my skills').click()
  await button(page, '7+ years').click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'What kind of work do you want?' })).toBeVisible()
  await button(page, 'Not sure yet').click()
  await expect(page.getByText('Pick at least one skill')).toBeVisible()
  await page.getByRole('main').getByLabel('Add a skill').first().fill('reactjs')
  await button(page, '+ React').first().click()
  await page.reload()
  await expect(page.getByRole('checkbox', { name: 'React', exact: true })).toBeChecked()
  await button(page, 'Continue').click()
  await button(page, 'Continue').click()
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Latest jobs' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Latest' })).toBeChecked()
  await page.getByRole('link', { name: 'AI Product Engineer' }).click()
  await expect(page.getByRole('article').getByText(/^(Matches|Missing) /)).toBeVisible()
})

test('the profile can be edited beside the conversation, or in a sheet on a phone', async ({ page, isMobile }) => {
  await addCv(page, 'senior.docx')
  await expect(button(page, 'That’s right')).toBeVisible()
  if (isMobile) await page.getByRole('button', { name: 'Show profile' }).click()
  const panel = isMobile ? page.getByRole('dialog', { name: 'Your profile' }) : page.getByRole('complementary', { name: 'Your profile' })
  await panel.getByLabel('Career stage').selectOption('lead')
  await panel.getByRole('button', { name: 'Remove Kafka' }).click()
  await expect(panel.getByRole('button', { name: 'Remove Kafka' })).toHaveCount(0)
  if (isMobile) await panel.getByRole('button', { name: 'Close profile' }).click()
  await expect(button(page, 'Lead or manager')).toHaveAttribute('aria-pressed', 'true')
})

test('data moves to another device in a file', async ({ page, browser, baseURL }) => {
  await setUpByHand(page, '3 to 7 years', 'Backend', 'Go')
  await page.goto('./')
  await page.getByRole('button', { name: 'Save: AI Product Engineer' }).click()
  await expect(page.getByRole('button', { name: 'Saved: AI Product Engineer' })).toBeVisible()
  await page.goto('settings/')
  const waiting = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download my data' }).click()
  const saved = await (await waiting).path()
  const other = await (await browser.newContext(baseURL ? { baseURL } : {})).newPage()
  await other.goto('settings/')
  const load = (text: string) => other.locator('input[type=file]').setInputFiles({ name: 'data.json', mimeType: 'application/json', buffer: Buffer.from(text) })
  await load('{"app":"other"}')
  await expect(other.getByText('Nothing was changed.')).toBeVisible()
  await load(readFileSync(saved, 'utf8'))
  await expect(other.getByText('Your data is loaded.')).toBeVisible()
  await other.goto('saved/')
  await expect(other.getByRole('link', { name: 'AI Product Engineer' })).toBeVisible()
  await other.goto('profile/')
  await expect(other.getByText('Backend', { exact: true }).first()).toBeAttached()
  await expect(other.getByRole('link', { name: 'Browse all jobs' })).toBeVisible()
  await other.context().close()
})

test('a page that cannot load says so', async ({ page }) => {
  await page.goto('./')
  await page.route('**/assets/Profile-*.js', (route) => route.abort())
  await page.getByRole('navigation').getByRole('link', { name: 'Profile' }).click()
  await expect(page.getByRole('alert')).toContainText('This page did not load')
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`set-up has no accessibility violations or overflow, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    const check = async (step: string) => {
      for (const width of [1280, 320]) {
        await page.setViewportSize({ width, height: 800 })
        expect((await new AxeBuilder({ page }).analyze()).violations, step).toEqual([])
        expect(await page.evaluate(() => document.documentElement.scrollWidth), step).toBeLessThanOrEqual(width)
      }
    }
    await addCv(page, 'student.pdf')
    await expect(button(page, 'That’s right')).toBeVisible()
    await check('stage')
    await page.getByRole('button', { name: 'Show profile' }).click()
    expect((await new AxeBuilder({ page }).analyze()).violations, 'sheet').toEqual([])
    await page.getByRole('button', { name: 'Close profile' }).click()
    await finish(page)
    await check('ready')
    await page.goto('./?sort=match')
    await expect(page.getByRole('heading', { name: 'Your best matches' })).toBeVisible()
    await check('matches')
  })
}
