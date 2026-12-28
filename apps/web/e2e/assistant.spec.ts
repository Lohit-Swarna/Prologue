import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { streamed, type Block } from '../../../packages/assistant/src/fakes.ts'

// The tests build staging with sign-in for mail and production without it. See ci.yml.
test.skip(!!process.env.LIVE_URL, 'It would need a real key')
test.beforeEach(({ page }) => page.setDefaultTimeout(8000))

/** The value, which must be there. */
function sure<T>(value: T | undefined): T { if (value === undefined) throw new Error('Missing'); return value }
const main = (page: Page) => page.getByRole('main')
const button = (page: Page, name: string | RegExp) => main(page).getByRole('button', { name, exact: true })
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
const shot = async (page: Page, name: string) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}-${test.info().project.name}.png`, fullPage: name !== 'chat' }) }
const noProblems = async (page: Page) => {
  // A colour halfway through a fade is not one that anybody reads.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0)
}

interface Asked { messages: { role: string; content: unknown }[]; mcp_servers?: unknown; tools: { name?: string }[] }
/** Stands in for Claude. A reply is a list of blocks, or a function of the request. */
async function claude(page: Page, replies: (Block[] | ((asked: Asked) => Block[]))[] = []) {
  const asked: Asked[] = []
  await page.route('https://api.anthropic.com/**', async (route) => {
    const request = route.request()
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { ...cors, 'access-control-allow-methods': '*' } })
    const good = request.headers().authorization === 'Bearer sk-ant-good'
    if (!good) return route.fulfill({ status: 401, headers: cors, json: { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } } })
    if (request.url().includes('/models')) return route.fulfill({ headers: cors, json: { data: [], has_more: false, first_id: null, last_id: null } })
    asked.push(request.postDataJSON() as Asked)
    const next = replies.shift() ?? [{ text: 'Nothing more to say.' }]
    await route.fulfill({ headers: { ...cors, 'content-type': 'text/event-stream' }, body: streamed(typeof next === 'function' ? next(sure(asked.at(-1))) : next) })
  })
  return asked
}
async function connect(page: Page) {
  await page.goto('staging/connections/')
  await page.getByLabel('Your Claude API key').fill('sk-ant-good')
  await main(page).getByRole('button', { name: 'Connect', exact: true }).first().click()
  await expect(page.getByLabel('Model for new chats')).toBeVisible()
}
async function say(page: Page, text: string) {
  await page.getByLabel('Your message').fill(text)
  await button(page, 'Send').click()
}

test('a key is checked, stays in the tab, and is not in the download', async ({ page }) => {
  await claude(page)
  await page.goto('staging/connections/')
  await noProblems(page)
  await shot(page, 'connections')
  await page.getByLabel('Your Claude API key').fill('sk-ant-bad')
  await main(page).getByRole('button', { name: 'Connect', exact: true }).first().click()
  await expect(page.getByText('Claude did not accept this key.')).toBeVisible()
  await connect(page)
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('sk-ant-good')
  await page.reload()
  await expect(page.getByLabel('Model for new chats')).toBeVisible()
  await page.goto('staging/settings/')
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Download my data').click()])
  const { readFile } = await import('node:fs/promises')
  expect(await readFile(await file.path(), 'utf8')).not.toContain('sk-ant-good')
  await button(page, 'Delete everything').click()
  await button(page, 'Yes, delete it all').click()
  await expect(page.getByText('Everything is deleted.')).toBeVisible()
  await page.goto('staging/assistant/')
  await expect(main(page).getByRole('link', { name: 'Connect Claude' })).toBeVisible()
  await noProblems(page)
  await shot(page, 'assistant-start')
})

test('the assistant finds real jobs, and saves only after a yes', async ({ page }) => {
  const ids = (asked: Asked) => [...JSON.stringify(asked.messages).matchAll(/\\+"id\\+":\\+"([^"\\]+)/g)].map((m) => m[1] ?? '')
  const asked = await claude(page, [
    [{ text: 'Let me look.' }, { use: 'search_jobs', input: { where: 'anywhere', show: 2 } }],
    (a) => [{ use: 'set_job_status', input: { ids: ids(a).slice(0, 1), status: 'saved' } }],
    [{ text: 'Saved. The first one suits you:\n- It asks for React\n- It is recent' }],
    (a) => [{ use: 'set_job_status', input: { ids: ids(a).slice(0, 1), status: 'none' } }],
    [{ text: 'I left it alone.' }],
  ])
  await connect(page)
  await main(page).getByRole('link', { name: 'Open the assistant' }).click()
  await button(page, 'Find jobs that fit me and save the best three').click()
  const change = page.getByRole('group', { name: 'A change to approve' })
  await expect(change).toContainText('Set these to “Saved”?')
  await expect(page.getByText('Searched the job list')).toBeVisible()
  await noProblems(page)
  await change.getByRole('button', { name: 'Yes, do it' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'It asks for React' })).toBeVisible()
  await expect(page.getByText(/about \$0\.0\d on your key/)).toBeVisible()
  await shot(page, 'chat')
  expect(sure(asked[1]).messages.slice(0, 1)).toEqual(sure(asked[0]).messages)

  await say(page, 'Take it off again')
  await change.last().getByRole('button', { name: 'No', exact: true }).click()
  await expect(page.getByText('I left it alone.')).toBeVisible()
  await page.getByRole('navigation').getByRole('link', { name: 'Saved' }).click()
  await expect(main(page).getByRole('combobox')).toHaveCount(1)
})

test('a message that failed goes back into the box', async ({ page }) => {
  await claude(page)
  await connect(page)
  await page.goto('staging/assistant/')
  await page.unroute('https://api.anthropic.com/**')
  await page.route('https://api.anthropic.com/**', (route) => route.fulfill({ status: 400, headers: cors, json: { type: 'error', error: { type: 'invalid_request_error', message: 'Your credit balance is too low' } } }))
  await say(page, 'Hello there')
  await expect(page.getByRole('alert')).toHaveText('Your Anthropic account is out of credit.')
  await expect(page.getByLabel('Your message')).toHaveValue('Hello there')
})

test('GitHub projects suggest skills', async ({ page }) => {
  await page.route('https://api.github.com/**', (route) => route.fulfill({ headers: cors, json: route.request().url().includes('/octocat/') ? [{ language: 'Python', topics: ['docker'] }] : {}, status: route.request().url().includes('/octocat/') ? 200 : 404 }))
  await page.goto('staging/connections/')
  const github = main(page).getByRole('listitem').filter({ has: page.getByRole('heading', { name: /^GitHub/ }) }).first()
  await github.getByLabel('GitHub user name').fill('nobody-here')
  await github.getByRole('button', { name: 'Connect' }).click()
  await expect(github).toContainText('There is no such user')
  await github.getByLabel('GitHub user name').fill('https://github.com/octocat')
  await github.getByRole('button', { name: 'Connect' }).click()
  await github.getByRole('button', { name: '+ Python' }).click()
  await expect(github.getByRole('button', { name: '+ Python' })).toHaveCount(0)
  await expect(github.getByRole('button', { name: '+ Docker' })).toBeVisible()
})

test('mail is read only after signing in, and never next to a server', async ({ page, context }) => {
  const asked = await claude(page, [[{ use: 'search_mail', input: { words: 'Kite' } }], [{ text: 'Kite wrote on Monday.' }], [{ text: 'Your issues.' }]])
  await context.route('https://accounts.google.com/**', async (route) => {
    const query = new URL(route.request().url()).searchParams
    const back = `${query.get('redirect_uri')}#state=${query.get('state')}&access_token=mail-token&expires_in=3600`
    // A page that goes on by itself, because redirects cannot be faked in WebKit.
    await route.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(back)})</script>` })
  })
  await page.route('https://gmail.googleapis.com/**', (route) => route.request().method() === 'OPTIONS' ? route.fulfill({ status: 204, headers: cors }) : route.fulfill({ headers: cors, json: route.request().url().includes('maxResults') ? { messages: [{ id: '1' }] } : { id: '1', snippet: 'We would like to talk', internalDate: '1766000000000' } }))
  await connect(page)
  await button(page, 'Connect: Gmail').click()
  const opened = context.waitForEvent('page')
  await button(page, 'Allow reading').click()
  await opened
  await expect(page.getByText('The assistant can read this mailbox')).toBeVisible()
  await button(page, 'Linear').click()
  await page.getByLabel('Access token, if it needs one').fill('server-token')
  await button(page, 'Add server').click()
  await expect(main(page).getByRole('heading', { name: 'linear' })).toBeVisible()
  await noProblems(page)
  await shot(page, 'connections-full')
  await main(page).getByRole('link', { name: 'Open the assistant' }).click()
  await page.getByLabel('Gmail').check({ force: true })
  await say(page, 'Did Kite answer?')
  await expect(page.getByText('Kite wrote on Monday.')).toBeVisible()
  expect(sure(asked[0]).mcp_servers).toBeUndefined()
  expect(JSON.stringify(sure(asked[1]).messages)).toContain('We would like to talk')
  await button(page, 'New chat').click()
  await page.getByLabel('linear').check({ force: true })
  await expect(page.getByLabel('Gmail')).not.toBeChecked()
  await say(page, 'My issues?')
  await expect(page.getByText('Your issues.')).toBeVisible()
  expect(sure(asked[2]).mcp_servers).toEqual([{ type: 'url', name: 'linear', url: 'https://mcp.linear.app/mcp', authorization_token: 'server-token' }])
  expect(sure(asked[2]).tools.map((t) => t.name)).not.toContain('search_mail')
})

test('skills can be added, switched off and removed', async ({ page }) => {
  await page.goto('staging/connections/')
  const add = (name: string, text: string) => page.locator('input[type=file]').setInputFiles({ name, mimeType: 'text/markdown', buffer: Buffer.from(text) })
  await add('notes.md', 'Just notes')
  await expect(page.getByText('There is no skill or remote server in this file')).toBeVisible()
  await add('SKILL.md', '---\nname: salary-talk\ndescription: Prepares a talk about pay\n---\nAsk for the range first.')
  await expect(page.getByText('Added: salary-talk')).toBeVisible()
  await page.getByRole('switch', { name: 'salary-talk' }).uncheck()
  await page.reload()
  await expect(page.getByRole('switch', { name: 'salary-talk' })).not.toBeChecked()
  await button(page, 'Remove: salary-talk').click()
  await expect(page.getByRole('switch', { name: 'salary-talk' })).toHaveCount(0)
})

test('a job someone applied for gets a follow-up draft in their own mail', async ({ page }) => {
  await page.goto('staging/connections/')
  await button(page, 'Connect: Outlook').click()
  // Once it shows, it is saved.
  await expect(button(page, 'Disconnect: Outlook')).toBeVisible()
  await page.goto('staging/jobs/')
  await main(page).getByRole('button', { name: /^Save/ }).first().click()
  await page.getByRole('navigation').getByRole('link', { name: 'Saved' }).click()
  await main(page).getByRole('combobox').first().selectOption({ label: 'Applied' })
  await expect(main(page).getByRole('link', { name: 'Open in Outlook' })).toHaveAttribute('href', /^https:\/\/outlook\.live\.com\/mail\/0\/deeplink\/compose\?subject=My%20application/)
  await noProblems(page)
})
