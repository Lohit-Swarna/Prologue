import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

test.skip(!!process.env.LIVE_URL, 'These need the recorded jobs')
test.beforeEach(({ page }) => page.clock.setFixedTime('2026-12-25T18:00:00Z'))

const cards = (page: Page) => page.locator('main li').filter({ has: page.getByRole('heading', { level: 3 }) })

test('real jobs are in the page before any script runs', async ({ request }) => {
  const html = await (await request.get('./')).text()
  expect(html).toContain('AI Product Engineer')
  expect(html).toContain('id="first-jobs"')
})

test('jobs are latest first, and say when the list was updated', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByText('Updated 3 hours ago')).toBeVisible()
  const times = await page.evaluate(async () => {
    const list = await (await fetch('jobs/local-0.json')).json() as { title: string; postedAt: string }[]
    return { titles: list.map((j) => j.title), sorted: list.every((j, i) => !i || (list[i - 1]?.postedAt ?? '') >= j.postedAt) }
  })
  expect(times.sorted).toBe(true)
  await expect(cards(page).getByRole('heading')).toHaveText(times.titles)
})

test('filters live in the address and survive a refresh', async ({ page }) => {
  await page.goto('./')
  const all = await cards(page).count()
  await page.getByText('SQL', { exact: true }).first().click()
  await expect(page).toHaveURL(/\?skills=sql$/)
  const some = await cards(page).count()
  expect(some).toBeGreaterThan(0)
  expect(some).toBeLessThan(all)
  await page.reload()
  await expect(page.getByRole('checkbox', { name: 'SQL' })).toBeChecked()
  await expect(cards(page)).toHaveCount(some)
})

test('typing fast, and in the middle of a word, loses nothing', async ({ page }) => {
  await page.goto('./')
  const box = page.getByLabel('Search jobs')
  await box.pressSequentially('data engineer pune')
  await expect(box).toHaveValue('data engineer pune')
  await box.press('Home')
  await box.pressSequentially('big ')
  await expect(box).toHaveValue('big data engineer pune')
})

test('no matches offers the one filter to relax', async ({ page }) => {
  await page.goto('./?q=zzz&skills=sql')
  await page.getByRole('button', { name: /Clear the search to see \d+ jobs?/ }).click()
  await expect(page).toHaveURL(/\?skills=sql$/)
  expect(await cards(page).count()).toBeGreaterThan(0)
})

test('no matches can offer two filters to relax', async ({ page }) => {
  await page.goto('./?q=zzz&pay=1')
  await page.getByRole('button', { name: /Clear the search and include jobs without pay to see \d+ jobs/ }).click()
  expect(await cards(page).count()).toBeGreaterThan(0)
})

test('a chosen skill stays visible beside an open job', async ({ page, isMobile }) => {
  test.skip(isMobile, 'On a phone the details cover the list')
  await page.goto('./?skills=sql')
  await page.getByRole('link', { name: 'AI Product Engineer' }).click()
  await expect(page.getByRole('checkbox', { name: 'SQL' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'React' })).toHaveCount(0)
})

test('open a job, save it, track it, and find it after a refresh', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'AI Product Engineer' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'AI Product Engineer' })).toBeFocused()
  await expect(page.getByRole('link', { name: 'Apply on company site' })).toHaveAttribute('href', /^https:\/\/jobs\.lever\.co\//)
  await page.reload()
  const details = page.getByRole('article')
  await details.getByRole('button', { name: 'Save: AI Product Engineer' }).click()
  await expect(details.getByRole('button', { name: 'Saved: AI Product Engineer' })).toBeVisible()
  await page.getByRole('navigation').getByRole('link', { name: 'Saved' }).click()
  await page.getByLabel('Status of AI Product Engineer').selectOption('interviewing')
  await page.reload()
  await expect(page.getByLabel('Status of AI Product Engineer')).toHaveValue('interviewing')
})

test('a change survives a refresh that cuts the database write short', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Save: AI Product Engineer' }).click()
  await expect(page.getByRole('button', { name: 'Saved: AI Product Engineer' })).toBeVisible()
  await page.goto('saved/')
  await page.evaluate(() => { IDBObjectStore.prototype.put = function () { this.transaction.abort(); return this.get('x') } })
  await page.getByLabel('Status of AI Product Engineer').selectOption('interviewing')
  await page.reload()
  await expect(page.getByLabel('Status of AI Product Engineer')).toHaveValue('interviewing')
})

test('hidden jobs leave the list and can come back', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'AI Product Engineer' }).click()
  await page.getByRole('button', { name: 'Hide' }).click()
  await page.getByRole('link', { name: 'Close details' }).click()
  await expect(page.getByRole('link', { name: 'AI Product Engineer' })).toHaveCount(0)
  await page.getByRole('navigation').getByRole('link', { name: 'Saved' }).click()
  await page.getByText('Hidden jobs (1)').click()
  await page.getByRole('button', { name: 'Show again: AI Product Engineer' }).click()
  await page.getByRole('navigation').getByRole('link', { name: 'Jobs' }).click()
  await expect(page.getByRole('link', { name: 'AI Product Engineer' })).toBeVisible()
})

test('delete everything removes saved jobs', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Save: AI Product Engineer' }).click()
  await expect(page.getByRole('button', { name: 'Saved: AI Product Engineer' })).toBeVisible()
  await page.goto('settings/')
  await page.getByRole('button', { name: 'Delete everything' }).click()
  await page.getByRole('button', { name: 'Yes, delete it all' }).click()
  await expect(page.getByText('Everything is deleted.')).toBeVisible()
  await page.goto('saved/')
  await expect(page.getByText('Nothing saved yet')).toBeVisible()
})

test('marks jobs found since the last visit, but none on a first visit', async ({ page }) => {
  await page.goto('./')
  await expect(cards(page).first()).toBeVisible()
  await expect(page.getByText('New', { exact: true })).toHaveCount(0)
  await page.evaluate(() => localStorage.setItem('prologue:production:visit', JSON.stringify({ previous: null, latest: '2026-12-24T00:00:00.000Z' })))
  await page.reload()
  await expect(page.getByText('New', { exact: true })).toHaveCount(await cards(page).count())
})

test('letters typed while the page is still starting are kept', async ({ page }) => {
  let release = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/assets/index-*.js', async (route) => { await held; await route.continue() })
  await page.goto('./', { waitUntil: 'commit' })
  const box = page.getByLabel('Search jobs')
  await box.pressSequentially('data ')
  release()
  await expect(page).toHaveURL(/\?q=data/)
  await box.pressSequentially('engineer')
  await expect(box).toHaveValue('data engineer')
  await expect(page).toHaveURL(/q=data\+engineer$/)
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(box).toHaveValue('')
})

test('an open page offers newer jobs, and does not move the list by itself', async ({ page }) => {
  await page.clock.install({ time: '2026-12-25T18:00:00Z' })
  const loaded = page.waitForResponse('**/jobs/local-0.json')
  await page.goto('./')
  await (await loaded).finished()
  const before = await cards(page).count()
  const fresh = (list: { id: string; title: string }[]) => [{ ...list[0], id: 'lever-new-1', title: 'Brand New Engineer', postedAt: '2026-12-25T18:01:00.000Z' }, ...list]
  await page.route('**/jobs/first.json', async (route) => {
    const body = await (await route.fetch()).json() as { meta: { updatedAt: string }; jobs: { id: string; title: string }[] }
    await route.fulfill({ json: { meta: { ...body.meta, updatedAt: '2026-12-25T18:02:00.000Z' }, jobs: fresh(body.jobs) } })
  })
  await page.route('**/jobs/local-0.json', async (route) => route.fulfill({ json: fresh(await (await route.fetch()).json() as { id: string; title: string }[]) }))
  await expect(page.getByText('Newer jobs have arrived.')).toHaveCount(0)
  await page.clock.runFor('06:00')
  await expect(page.getByText('Newer jobs have arrived.')).toBeVisible()
  await expect(cards(page)).toHaveCount(before)
  await page.getByRole('button', { name: 'Show them' }).click()
  await expect(cards(page).first()).toContainText('Brand New Engineer')
  await expect(page.getByText('Newer jobs have arrived.')).toHaveCount(0)
})

test('warns when the list is over three hours old', async ({ page }) => {
  await page.clock.setFixedTime('2026-12-25T18:10:00Z')
  await page.goto('./')
  await expect(page.getByText('This list is more than 3 hours old')).toBeVisible()
})

test('says so when jobs cannot load, and tries again', async ({ page }) => {
  await page.route('**/jobs/local-*.json', (route) => route.abort())
  await page.goto('./')
  await expect(page.getByText('Only the newest jobs loaded')).toBeVisible()
  await page.unroute('**/jobs/local-*.json')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('Only the newest jobs loaded')).toHaveCount(0)
})

test('a closed job says it is gone', async ({ page }) => {
  await page.goto('jobs/lever-nobody-1/')
  await expect(page.getByRole('heading', { name: 'This job is no longer listed' })).toBeVisible()
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`job details have no accessibility violations or overflow, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await page.goto('./')
    await page.getByRole('link', { name: 'AI Product Engineer' }).click()
    await expect(page.getByText('From the job post')).toBeVisible()
    for (const width of [1280, 320]) {
      await page.setViewportSize({ width, height: 800 })
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  })
}
