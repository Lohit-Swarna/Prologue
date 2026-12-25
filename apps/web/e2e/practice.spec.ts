import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const main = (page: Page) => page.getByRole('main')
const button = (page: Page, name: string) => main(page).getByRole('button', { name, exact: true })
const question = (page: Page) => main(page).getByRole('heading', { level: 1 })
const answer = (page: Page) => page.getByLabel('Your answer')
const complete = 'For my last project I built a small shop page with two friends, and I made the basket with React and Docker because everyone needed it first. In the end forty people used it.'

async function begin(page: Page, { stage = 'Student', role = 'Frontend', skill = 'react' } = {}) {
  await page.goto('practice/')
  await main(page).getByLabel('Career stage').selectOption({ label: stage })
  await main(page).getByLabel('Role').selectOption({ label: role })
  if (skill) {
    await main(page).getByLabel('Add a skill').fill(skill)
    await button(page, '+ React').click()
  }
  await button(page, 'Start').click()
  await expect(page.getByText('Question 1 of')).toBeVisible()
}
async function send(page: Page, text: string) {
  const before = await question(page).textContent()
  await answer(page).fill(text)
  await button(page, 'Send answer').click()
  await expect(question(page)).not.toHaveText(before ?? '')
}
const noProblems = async (page: Page) => {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
}

test.beforeEach(({ page }) => page.setDefaultTimeout(8000))

test('a student finishes a short interview and looks back on it', async ({ page }) => {
  const sent: string[] = []
  page.on('request', (r) => sent.push(r.url() + (r.postData() ?? '')))
  await page.goto('practice/')
  await button(page, 'Start').click()
  await expect(page.getByText('Choose your career stage and your role first.')).toBeVisible()
  await begin(page)
  await expect(question(page)).toBeFocused()
  await noProblems(page)

  await button(page, 'Send answer').click()
  await expect(page.getByText('Write something first')).toBeVisible()
  await expect(answer(page)).toBeFocused()

  await send(page, 'I study physics. MARKER-7141')
  await expect(question(page)).toContainText('Tell me about a page or small app you built')
  await send(page, 'A page.')
  await expect(page.getByText('One more thing about that')).toBeVisible()
  await send(page, complete)
  await expect(question(page)).toContainText('React')
  await send(page, complete)

  await expect(question(page)).toHaveText('That’s the interview.')
  await expect(question(page)).toBeFocused()
  await expect(page.getByText('You ticked 0 of 8 points.')).toBeVisible()
  await page.getByLabel('I said which parts I built myself.').check()
  await expect(page.getByText('You ticked 1 of 8 points.')).toBeVisible()
  await page.getByLabel('A note to yourself').fill('Say why, not only what')
  await noProblems(page)

  // Docker was in the answers, and not in the profile.
  await button(page, 'Add Docker').click()
  await expect(button(page, 'Add Docker')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'New jobs that fit' })).toBeVisible()

  await page.reload()
  await expect(page.getByLabel('A note to yourself')).toHaveValue('Say why, not only what')
  await button(page, 'Practise again').click()
  await main(page).getByRole('button', { name: /^Frontend, / }).click()
  await expect(page.getByText('You ticked 1 of 8 points.')).toBeVisible()
  await button(page, 'Back to practice').click()

  // The next interview asks something else.
  await button(page, 'Start').click()
  await send(page, 'Hello again')
  await expect(question(page)).not.toContainText('Tell me about a page or small app you built')
  expect(sent.filter((s) => s.includes('MARKER-7141'))).toEqual([])
})

test('the home page leads to practice', async ({ page }) => {
  await page.goto('./')
  await main(page).getByRole('link', { name: 'Practise an interview' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Say it here first.')
})

test('nothing is lost by a refresh, a pause or leaving the page', async ({ page }) => {
  await begin(page)
  await answer(page).pressSequentially('Half of my ans')
  await page.reload()
  await expect(question(page)).toHaveText('Paused')
  await noProblems(page)
  await button(page, 'Continue').click()
  await expect(answer(page)).toHaveValue('Half of my ans')

  await page.getByRole('navigation').getByRole('link', { name: 'Jobs' }).click()
  await page.getByRole('navigation').getByRole('link', { name: 'Practice' }).click()
  await expect(question(page)).toHaveText('Paused')
  await button(page, 'Continue').click()
  await button(page, 'Pause').click()
  await button(page, 'Finish now').click()
  await expect(page.getByText('Half of my ans')).toBeVisible()
})

test('a lead is asked about leading, and a sleeping device stops the clock', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-25T18:00:00Z') })
  await begin(page, { stage: 'Lead or manager', role: 'Backend', skill: '' })
  await expect(question(page)).toContainText('your team')
  await page.clock.runFor('02:05')
  await expect(page.getByText('2 minutes of about 7')).toBeVisible()
  await page.clock.fastForward('30:00')
  await expect(question(page)).toHaveText('Paused')
  await button(page, 'Continue').click()
  await expect(page.getByText('2 minutes of about 7')).toBeVisible()
})

test('the interview stops at its limit, and keeps the unfinished answer', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-25T18:00:00Z') })
  await begin(page)
  await answer(page).fill('I was still writing')
  await page.clock.runFor('10:20')
  await expect(question(page)).toHaveText('Time’s up, and that’s fine.')
  await expect(page.getByText('I was still writing')).toBeVisible()
})

test('works with the keyboard alone, and in Hindi', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have no Tab key')
  await begin(page)
  await page.keyboard.press('Tab')
  while (!(await answer(page).evaluate((e) => e === document.activeElement))) await page.keyboard.press('Tab')
  await page.keyboard.type('Hello, I am learning.')
  while (!(await button(page, 'Send answer').evaluate((e) => e === document.activeElement))) await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Question 2 of')).toBeVisible()
  await page.goto('hi/practice/')
  await expect(question(page)).toHaveText('रुका हुआ है')
  await main(page).getByRole('button', { name: 'जारी रखें' }).click()
  await noProblems(page)
})
