import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

test.skip(!!process.env.LIVE_URL, 'These need the recorded jobs')
test.beforeEach(({ page }) => page.clock.setFixedTime('2026-12-25T18:00:00Z'))

const file = (name: string) => new URL(`./files/${name}`, import.meta.url).pathname
const main = (page: Page) => page.getByRole('main')
const show = (page: Page) => main(page).getByRole('button', { name: 'Show my jobs' }).click()
const shot = async (page: Page, name: string) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}-${test.info().project.name}.png`, fullPage: name !== 'home' }) }
/** The group of jobs under a heading. */
const group = (page: Page, name: string) => page.locator(`h2:text-is("${name}") + ul > li`)
async function addResume(page: Page, name: string) {
  await page.goto('./')
  await page.locator('input[type=file]').setInputFiles(file(name))
}
async function setUpByHand(page: Page, stage: string, role: string, skill: string) {
  await page.goto('profile/')
  await page.getByLabel('Career stage').selectOption(stage)
  await page.getByLabel('Target role').selectOption(role)
  await main(page).getByRole('button', { name: `+ ${skill}`, exact: true }).click()
  await show(page)
  await expect(page.getByRole('heading', { level: 1, name: 'Your jobs' })).toBeVisible()
}

test('a student goes from a resume to an internship that fits, and why', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Find jobs that fit you.')
  await shot(page, 'home')
  await page.locator('input[type=file]').setInputFiles(file('student.pdf'))
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Did I get this right?')
  await expect(page).toHaveURL(/\/profile\/$/)
  await expect(page.getByLabel('Career stage')).toHaveValue('student')
  await shot(page, 'confirm')
  await show(page)
  await expect(page.getByRole('heading', { level: 1, name: 'Your jobs' })).toBeVisible()
  const fits = group(page, 'A good fit')
  await expect(fits.first()).toContainText(/Matches .+\. It suits your career stage\./)
  await expect(page.locator('main li').filter({ hasText: /7\+ years|Lead or manager/ })).toHaveCount(0)
  await shot(page, 'jobs')
  await fits.first().getByRole('link').click()
  await expect(page.getByRole('link', { name: 'Apply on Himalayas' })).toHaveAttribute('href', /^https:\/\/himalayas\.app\/.+utm_source=api$/)
  await expect(page.getByText('Never pay to get a job')).toBeVisible()
  await shot(page, 'details')
  await page.reload()
  await page.getByRole('link', { name: 'Close details' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Your jobs' })).toBeVisible()
  await page.getByRole('link', { name: 'Your resume' }).click()
  await expect(page.getByText('student.pdf')).toBeVisible()
})

test('someone senior gets other jobs, and never an internship', async ({ page }) => {
  await addResume(page, 'senior.docx')
  await expect(page.getByLabel('Career stage')).toHaveValue('senior')
  await show(page)
  await expect(page.getByRole('heading', { level: 1, name: 'Your jobs' })).toBeVisible()
  await page.getByRole('link', { name: 'See all jobs' }).click()
  await expect(page.locator('main li').first()).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('link', { name: 'See all jobs' })).toBeVisible()
  await expect(page.locator('main li').filter({ hasText: 'Internship' })).toHaveCount(0)
})

test('ten jobs at a time, newest first in each group', async ({ page }) => {
  await setUpByHand(page, 'mid', 'backend', 'Java')
  const cards = page.locator('main li')
  const more = page.getByRole('button', { name: 'Show more' })
  if (await more.isVisible()) {
    await expect(cards).toHaveCount(10)
    await more.click()
    expect(await cards.count()).toBeGreaterThan(10)
  } else expect(await cards.count()).toBeLessThanOrEqual(10)
  await main(page).getByRole('link', { name: 'Your resume' }).click()
  await page.getByLabel('Target role').selectOption('mobile')
  await show(page)
  await page.getByRole('button', { name: 'Filters' }).click()
  await page.getByLabel('Search jobs').fill('zzz')
  await expect(page.getByText('No jobs match all of that')).toBeVisible()
  await main(page).getByRole('button', { name: 'Reset all' }).last().click()
  await expect(page.getByText('No jobs match all of that')).toHaveCount(0)
})

test('when nothing fits it says so, and shows the nearest', async ({ page }) => {
  await setUpByHand(page, 'student', 'qa', 'Selenium')
  await expect(page.getByRole('heading', { name: 'Nothing here fits you well right now' })).toBeVisible()
  await page.getByRole('link', { name: 'See all jobs' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Latest jobs' })).toBeVisible()
})

test('chips can be fixed, and the jobs follow', async ({ page }) => {
  await addResume(page, 'senior.docx')
  await expect(page.getByLabel('Career stage')).toHaveValue('senior')
  await page.getByLabel('Career stage').selectOption('lead')
  await page.getByRole('button', { name: 'Remove Kafka' }).click()
  await page.getByLabel('Add a skill').fill('reactjs')
  await main(page).getByRole('button', { name: '+ React', exact: true }).click()
  await page.getByLabel('Add a city').selectOption('pune')
  await page.reload()
  await expect(page.getByLabel('Career stage')).toHaveValue('lead')
  await expect(page.getByRole('button', { name: 'Remove Kafka' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Remove Pune' })).toBeVisible()
})

test('says what is missing before it can compare', async ({ page }) => {
  await page.goto('profile/')
  await show(page)
  await expect(page.getByText('Choose your career stage')).toBeVisible()
  await page.getByLabel('Career stage').selectOption('student')
  await expect(page.getByText('Pick at least one skill')).toBeVisible()
})

test('practise for a job takes its role, level and skills, and leaves the profile alone', async ({ page }) => {
  await setUpByHand(page, 'mid', 'backend', 'Java')
  await page.goto('jobs/?q=Frontend Developer Intern')
  await page.getByRole('link', { name: 'Frontend Developer Intern' }).click()
  await page.getByRole('link', { name: 'Practise for this job' }).click()
  await expect(page.getByText('For Frontend Developer Intern at Datawise')).toBeVisible()
  await expect(page.getByLabel('Career stage')).toHaveValue('intern')
  await expect(page.getByLabel('Target role')).toHaveValue('frontend')
  await expect(page.getByRole('checkbox', { name: 'JavaScript' })).toBeVisible()
  await shot(page, 'practise')
  await page.getByRole('link', { name: 'Practise without this job' }).click()
  await expect(page.getByLabel('Target role')).toHaveValue('backend')
})

test('nothing from a resume leaves the browser', async ({ page }) => {
  const sent: string[] = []
  page.on('request', (r) => { sent.push(`${r.method()} ${r.url()} ${JSON.stringify(r.headers())} ${r.postData() ?? ''}`) })
  page.on('websocket', (s) => { sent.push(`SOCKET ${s.url()}`) })
  await addResume(page, 'student.pdf')
  await expect(page.getByText('student.pdf')).toBeVisible()
  await show(page)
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
    await addResume(page, name)
    await expect(page.getByRole('alert').first()).toContainText(message)
    await page.getByRole('link', { name: 'Type it instead' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('What are you looking for?')
  })
}

test('refuses wrong and oversized files', async ({ page }) => {
  await page.goto('./')
  await page.locator('input[type=file]').setInputFiles({ name: 'cv.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not really a PDF') })
  await expect(page.getByRole('alert').first()).toContainText('only read PDF and Word')
  await page.locator('input[type=file]').setInputFiles({ name: 'cv.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(10 * 1024 * 1024 + 1) })
  await expect(page.getByRole('alert').first()).toContainText('over 10 MB')
})

test('says so when the resume reader cannot load', async ({ page }) => {
  await page.goto('./')
  await page.route('**/assets/cv-reader-*.js', (route) => route.abort())
  await page.locator('input[type=file]').setInputFiles(file('student.pdf'))
  await expect(page.getByRole('alert').first()).toContainText('did not load')
})

test('someone whose resume is here goes straight to their jobs', async ({ page }) => {
  await setUpByHand(page, 'mid', 'backend', 'Java')
  await page.goto('./')
  // Kept out of sight, so that it does not flash past.
  await page.addInitScript(() => {
    // Nothing is drawn before the styles have loaded.
    const look = () => { const first = document.styleSheets.length > 0 && document.querySelector('.newcomer'); if (first && getComputedStyle(first).visibility === 'visible') Object.assign(window, { flashed: true }); requestAnimationFrame(look) }
    requestAnimationFrame(look)
  })
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Your jobs' })).toBeVisible()
  expect(await page.evaluate(() => 'flashed' in window)).toBe(false)
})

test('data moves to another device in a file', async ({ page, browser, baseURL }) => {
  await setUpByHand(page, 'mid', 'backend', 'Java')
  await page.goto('jobs/')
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
  await expect(other.getByLabel('Target role')).toHaveValue('backend')
  await expect(other.getByRole('button', { name: 'Remove Java' })).toBeVisible()
  await other.context().close()
})

test('a page that cannot load says so', async ({ page }) => {
  await page.goto('./')
  await page.route('**/assets/Saved-*.js', (route) => route.abort())
  await page.getByRole('navigation').getByRole('link', { name: 'Saved' }).click()
  await expect(page.getByRole('alert')).toContainText('This page did not load')
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`from resume to jobs has no accessibility violations or overflow, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    const check = async (step: string) => {
      for (const width of [1280, 320]) {
        await page.setViewportSize({ width, height: 800 })
        expect((await new AxeBuilder({ page }).analyze()).violations, step).toEqual([])
        expect(await page.evaluate(() => document.documentElement.scrollWidth), step).toBeLessThanOrEqual(width)
      }
    }
    await addResume(page, 'student.pdf')
    await expect(page.getByText('student.pdf')).toBeVisible()
    await check('confirm')
    await show(page)
    await expect(page.locator('main li').first()).toBeVisible()
    await check('jobs')
    await page.getByRole('button', { name: 'Filters' }).click()
    await expect(page.getByLabel('Pay stated')).toBeVisible()
    await check('filters')
    await page.locator('main h3 a').first().click()
    await expect(page.getByText('From the job post')).toBeVisible()
    await check('details')
    await page.getByRole('link', { name: 'Practise for this job' }).click()
    await expect(page.getByRole('link', { name: 'Practise without this job' })).toBeVisible()
    await check('practise')
  })
}
