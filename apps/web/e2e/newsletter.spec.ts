import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { sendDue, serveNewsletter, type Mail, type NewsletterService } from '@prologue/newsletter'
import { fakeSubscribers } from '../../../packages/newsletter/src/fakes.ts'

// The tests build staging with a newsletter and production without one. See ci.yml.
const url = 'https://newsletter.example/newsletter'
test.skip(!!process.env.LIVE_URL, 'The live site has a real newsletter, or none')
test.beforeEach(({ page }) => page.setDefaultTimeout(8000))
const main = (page: Page) => page.getByRole('main')
const button = (page: Page, name: string) => main(page).getByRole('button', { name, exact: true })
const noProblems = async (page: Page) => {
  // A colour halfway through a fade is not one that anybody reads.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0)
}

/** The real service with a stand-in for the database and the mail service. */
async function newsletter(page: Page, down = () => false) {
  const { book, people } = fakeSubscribers()
  const mails: Mail[] = []
  const service = (): NewsletterService => ({
    subscribers: book, mailer: { send: (mail) => { mails.push(mail); return Promise.resolve() } }, secret: 'a secret for tests only, long enough', timerKey: 't', webhookSecret: null, bits: 6, now: Date.now, log: () => undefined,
    letterhead: { brand: 'Prologue', site: new URL(/^.*?\/staging\//.exec(page.url())?.[0] ?? '').href, service: url, postal: null },
  })
  await page.route(`${url}**`, async (route) => {
    const request = route.request()
    if (down()) return route.abort()
    const { origin } = new URL(page.url())
    const reply = await serveNewsletter(new Request(request.url(), { method: request.method(), headers: { origin, 'content-type': 'application/json' }, body: request.postData() }), '203.0.113.9', service())
    await route.fulfill({ status: reply.status, headers: Object.fromEntries(reply.headers), body: await reply.text() })
  })
  return { people, mails, service, link: (at: number, name: string) => new RegExp(`https?://\\S+#${name}=\\S+`).exec(mails[at]?.text ?? '')?.[0] ?? '' }
}
const saveFirst = (page: Page) => main(page).getByRole('list').last().getByRole('button', { name: /^Save/ }).first().click()

test('someone joins, gets one correct email and leaves in one click', async ({ page }) => {
  const { people, mails, service, link } = await newsletter(page)
  await page.goto('staging/email/')
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Want new jobs by email, once a week?')
  await button(page, 'Send me jobs').click()
  await expect(main(page).getByRole('alert')).toHaveText('Enter an email address, such as name@example.com.')
  await main(page).getByLabel('Your email address').fill('asha@example.com')
  await button(page, 'Send me jobs').click()
  await expect(main(page).getByRole('alert')).toHaveText('Add at least one skill.')
  await main(page).getByLabel('Add a skill').fill('AWS')
  await main(page).getByRole('button', { name: '+ AWS', exact: true }).click()
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Want new AWS jobs by email, once a week?')
  await noProblems(page)
  await button(page, 'Send me jobs').click()
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Check your inbox')
  await expect(main(page)).toContainText('asha@example.com')
  expect(mails).toHaveLength(1)

  // Opening the link alone does not count as a yes, because mail programs do that too.
  await page.goto(link(0, 'confirm'))
  await expect(button(page, 'Yes, send me jobs')).toBeVisible()
  expect(page.url()).not.toContain('confirm')
  expect([...people.values()][0]?.confirmed).toBe(false)
  await button(page, 'Yes, send me jobs').click()
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('You will get new jobs by email')
  await noProblems(page)

  // The jobs come from the site itself.
  const site = { ...service(), now: () => Date.parse('2026-12-26T08:00:00Z') }
  expect(await sendDue({ ...site, fetch: async (u) => { const r = await page.request.get(String(u)); return new Response(await r.text(), { status: r.status() }) } })).toMatchObject({ failed: 0 })
  expect(mails, 'one email with jobs').toHaveLength(2)
  await sendDue(site)
  expect(mails, 'and not a second').toHaveLength(2)
  await page.goto(link(1, 'leave'))
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('You will get no more emails')
  expect(people.size).toBe(0)
  await page.goto(link(1, 'change'))
  await expect(main(page).getByRole('alert')).toContainText('This address gets no jobs from us.')
})

test('choices can be changed from an email, also after a refresh', async ({ page }) => {
  const { people, link } = await newsletter(page)
  await page.goto('staging/email/')
  await main(page).getByLabel('Add a skill').fill('Java')
  await main(page).getByRole('button', { name: '+ Java', exact: true }).click()
  await main(page).getByLabel('Your email address').fill('b@example.com')
  await button(page, 'Send me jobs').click()
  await expect(main(page)).toContainText('Check your inbox')
  await page.goto(link(0, 'confirm'))
  await button(page, 'Yes, send me jobs').click()
  await main(page).getByText('Every day', { exact: true }).click()
  await button(page, 'Save changes').click()
  await expect(main(page).getByRole('status').last()).toHaveText('Saved.')
  expect([...people.values()][0]?.every).toBe('day')
  await page.goto('staging/email/#change=broken.token')
  await expect(main(page).getByRole('alert')).toContainText('This link is too old or not complete.')
  await page.reload()
  await expect(main(page).getByRole('alert')).toContainText('This link is too old or not complete.')
})

test('the card waits until a job is saved, and "Not now" hides it', async ({ page }) => {
  await newsletter(page)
  await page.goto('staging/jobs/')
  const card = main(page).getByRole('heading', { name: /by email, once a week/ })
  await expect(main(page).getByRole('list').last().getByRole('button', { name: /^Save/ }).first()).toBeVisible()
  await expect(card).toHaveCount(0)
  await saveFirst(page)
  await expect(card).toBeVisible()
  await noProblems(page)
  await main(page).getByText('Choose skills, stage, place and how often').click()
  await expect(main(page).getByLabel('Add a skill')).toBeVisible()
  await noProblems(page)
  await button(page, 'Not now').click()
  await expect(card).toHaveCount(0)
  await page.reload()
  await expect(main(page).getByRole('list').last().getByRole('button').first()).toBeVisible()
  await page.waitForTimeout(500)
  await expect(card).toHaveCount(0)
})

test('without a connection it says so and keeps what was typed', async ({ page }) => {
  await newsletter(page, () => true)
  await page.goto('staging/ja/email/')
  await main(page).getByLabel('スキルを追加').fill('React')
  await main(page).getByRole('button', { name: '+ React', exact: true }).click()
  await main(page).getByLabel('メールアドレス').fill('a@example.com')
  await button(page, '求人を受け取る').click()
  await expect(main(page).getByRole('alert')).toContainText('うまくいきませんでした')
  await expect(main(page).getByLabel('メールアドレス')).toHaveValue('a@example.com')
  await noProblems(page)
})

test('a site without a newsletter shows nothing about it', async ({ page }) => {
  await page.goto('jobs/')
  await saveFirst(page)
  await page.waitForTimeout(500)
  await expect(page.getByText(/by email/i)).toHaveCount(0)
  await page.goto('settings/')
  await expect(main(page).getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByText(/by email/i)).toHaveCount(0)
})
