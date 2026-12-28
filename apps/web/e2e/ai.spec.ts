import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { serve } from '@prologue/interviewer'
import { fakeLedger, fakeModel } from '../../../packages/interviewer/src/fakes.ts'

// The tests build staging with an AI interviewer and production without one. See ci.yml.
const service = 'https://interviewer.example/interview'
test.skip(!!process.env.LIVE_URL, 'The live site has a real interviewer, or none')
test.beforeEach(({ page }) => page.setDefaultTimeout(8000))

const main = (page: Page) => page.getByRole('main')
const button = (page: Page, name: string) => main(page).getByRole('button', { name, exact: true })
const question = (page: Page) => main(page).getByRole('heading', { level: 1 })
const said = 'For my last project I built a small shop page with two friends, and I made the basket with React because everyone needed it first. In the end forty people used it.'
const good = { evidence: 'enough', level: 4, quote: 'I made the basket with React because everyone needed it first', worked: 'You said what you made and why.', missing: 'How you checked it.', stronger: 'I made the basket with React first, because everyone needed it.', practise: 'Say how you tested the basket.' }
const noProblems = async (page: Page) => {
  // A colour halfway through a fade is not one that anybody reads.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0)
}

/** The real service with a stand-in for the model and the database. */
async function interviewer(page: Page, replies: (object | null | Error)[], { ledger = fakeLedger(), down = (): boolean => false } = {}) {
  const model = fakeModel(replies)
  const bodies: string[] = []
  await page.route(service, async (route) => {
    const request = route.request()
    if (down()) return route.abort()
    bodies.push(request.postData() ?? '')
    const { origin } = new URL(page.url())
    const reply = await serve(new Request(service, { method: request.method(), headers: { origin, 'content-type': 'application/json' }, body: request.postData() }), '203.0.113.9',
      { model, writer: null, ledger, secret: 'a secret for tests only', origin, now: Date.now, log: () => undefined, bits: 6 })
    await route.fulfill({ status: reply.status, headers: Object.fromEntries(reply.headers), body: await reply.text() })
  })
  return { asked: model.asked, bodies }
}
async function choose(page: Page) {
  await page.goto('staging/practice/')
  await main(page).getByLabel('Career stage').selectOption({ label: 'Student' })
  await main(page).getByLabel('Role').selectOption({ label: 'Frontend' })
  await main(page).getByLabel('An AI interviewer').check({ force: true })
}
async function send(page: Page, text: string) {
  await page.getByLabel('Your answer').fill(text)
  await button(page, 'Send answer').click()
}
const start = async (page: Page) => {
  await button(page, 'Start').click()
  await expect(page.getByText('Question 1 of')).toBeVisible()
}

test('an AI asks a follow-up in its own words, and gives feedback with proof', async ({ page }) => {
  const { asked, bodies } = await interviewer(page, [{ text: 'Which part of the shop page did you make?' }, good])
  await choose(page)
  await expect(page.getByText('an AI is asking')).toBeVisible()
  await expect(page.getByText('Anthropic may keep the answers for up to 30 days')).toBeVisible()
  await noProblems(page)
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/choose-${test.info().project.name}.png`, fullPage: true })
  await start(page)
  await send(page, 'Hi, I study physics.')
  await expect(page.getByText('Question 2 of')).toBeVisible()
  await send(page, 'My name is Meera Pillai. A shop page.')
  await expect(question(page)).toHaveText('Which part of the shop page did you make?')
  await expect(question(page)).toBeFocused()
  await send(page, said)

  await expect(question(page)).toHaveText('That’s the interview.')
  await expect(page.getByRole('heading', { name: 'Level 4 of 5: Strong' })).toBeVisible()
  await expect(page.getByText(`“${good.quote}”`)).toBeVisible()
  await expect(page.getByText('Practice result, not a hiring decision.')).toBeVisible()
  await expect(page.getByText('Which part of the shop page did you make?')).toBeVisible()
  await noProblems(page)
  // The model never sees a name, and nothing from the profile or the first question is sent.
  expect(asked).toHaveLength(2)
  expect(JSON.stringify(asked)).not.toMatch(/Meera|Pillai/)
  expect(bodies.join()).not.toMatch(/physics|"profile"|"cv"/)

  await button(page, 'This feedback is wrong').click()
  await expect(page.getByText('Marked as wrong.')).toBeVisible()
  await page.reload()
  await expect(button(page, 'This feedback is wrong')).toHaveAttribute('aria-pressed', 'true')
  expect(asked).toHaveLength(2)

  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/report-${test.info().project.name}.png`, fullPage: true })
  await page.emulateMedia({ media: 'print' })
  if (process.env.SHOTS && test.info().project.name === 'chromium') await page.pdf({ path: `${process.env.SHOTS}/report.pdf` })
  await expect(button(page, 'Save as PDF')).toBeHidden()
  await expect(page.getByText(`“${good.quote}”`)).toBeVisible()
})

test('the interview goes on when the AI stops working, and feedback can be asked for again', async ({ page }) => {
  let down = false
  await interviewer(page, [{ ...good, quote: 'something never said' }, { ...good, quote: 'also never said' }], { down: () => down })
  await choose(page)
  await start(page)
  await send(page, 'Hi')
  await expect(page.getByText('Question 2 of')).toBeVisible()
  down = true
  await send(page, 'A shop page.')
  await expect(page.getByText('One more thing about that')).toBeVisible()
  await expect(question(page)).not.toHaveText('')
  await send(page, said)
  await expect(page.getByText('The AI could not be reached.')).toBeVisible()
  await expect(page.getByText(/^You ticked 0 of/)).toBeVisible()
  await noProblems(page)
  down = false
  await button(page, 'Try again').click()
  // Two invented quotes are never shown.
  await expect(page.getByRole('heading', { name: 'Not enough evidence' })).toBeVisible()
  await expect(page.getByText('never said')).toHaveCount(0)
})

test('says why the AI is not free, and offers the guided version', async ({ page }) => {
  await interviewer(page, [], { ledger: fakeLedger(2, 0) })
  await choose(page)
  await button(page, 'Start').click()
  await expect(page.getByText('The AI has reached its spending limit for today.')).toBeVisible()
  await noProblems(page)
  await button(page, 'Start the guided version').click()
  await expect(page.getByText('Question 1 of')).toBeVisible()
})

test('shows the level from last time, until it is marked as wrong', async ({ page }) => {
  await interviewer(page, [{ ...good, level: 3 }, good, good])
  await choose(page)
  await main(page).getByLabel('Add a skill').fill('react')
  await button(page, '+ React').click()
  await start(page)
  await send(page, 'Hi')
  await expect(page.getByText('Question 2 of')).toBeVisible()
  await button(page, 'Skip this one').click()
  await expect(page.getByText('Question 3 of')).toBeVisible()
  await send(page, said)
  await expect(page.getByRole('heading', { name: 'Level 3 of 5: Solid' })).toBeVisible()
  await button(page, 'Practise again').click()
  await start(page)
  await send(page, 'Hi')
  await button(page, 'Skip this one').click()
  await expect(page.getByText('Question 3 of')).toBeVisible()
  await send(page, said)
  await expect(page.getByRole('heading', { name: 'Level 4 of 5: Strong' })).toBeVisible()
  await expect(page.getByText('Last time: level 3')).toBeVisible()
  await button(page, 'This feedback is wrong').click()
  await expect(page.getByText('Last time: level 3')).toHaveCount(0)
})

test('a site without an AI interviewer does not mention one', async ({ page }) => {
  await page.goto('practice/')
  await expect(question(page)).toHaveText('Say it here first.')
  await expect(page.getByText('An AI interviewer')).toHaveCount(0)
  expect(await page.locator('meta[http-equiv]').getAttribute('content')).toContain("connect-src 'self';")
  await page.goto('privacy/')
  await expect(page.getByRole('heading', { name: 'The assistant and connections' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Where your answers go with the AI' })).toHaveCount(0)
  await page.goto('staging/hi/privacy/')
  await expect(page.getByText('Anthropic').first()).toBeVisible()
  await noProblems(page)
})
