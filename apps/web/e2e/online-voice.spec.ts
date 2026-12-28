import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { serve } from '@prologue/interviewer'
import { fakeLedger, fakeModel, fakeWriter } from '../../../packages/interviewer/src/fakes.ts'

// Staging is built with online voice. The real service answers here, with a stand-in for ElevenLabs.
const service = 'https://interviewer.example/interview'
const recording = new URL('./files/speech.wav', import.meta.url).pathname
test.skip(!!process.env.LIVE_URL, 'The live site has a real service, or none')
test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(8000)
  // Plays a recording as the microphone, in every browser. Only the permission step is not real.
  await page.addInitScript((wav) => {
    const getUserMedia = async () => {
      const context = new AudioContext()
      const source = context.createBufferSource()
      source.buffer = await context.decodeAudioData(Uint8Array.from(atob(wav), (c) => c.charCodeAt(0)).buffer)
      const out = context.createMediaStreamDestination()
      source.connect(out)
      source.start()
      return out.stream
    }
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia } })
  }, readFileSync(recording).toString('base64'))
})
const main = (page: Page) => page.getByRole('main')
const button = (page: Page, name: string) => main(page).getByRole('button', { name, exact: true })

async function setUp(page: Page, texts: (string | Error)[]) {
  const writer = fakeWriter(texts)
  const ledger = fakeLedger()
  await page.route(service, async (route) => {
    const request = route.request()
    const { origin } = new URL(page.url())
    const reply = await serve(new Request(service, { method: request.method(), headers: { origin, 'content-type': request.headers()['content-type'] ?? '' }, body: request.postDataBuffer() ? new Uint8Array(request.postDataBuffer() ?? []) : null }), '203.0.113.9',
      { model: fakeModel([]), writer, ledger, secret: 'a secret for tests only', origin, now: Date.now, log: () => undefined, bits: 6 })
    await route.fulfill({ status: reply.status, headers: Object.fromEntries(reply.headers), body: await reply.text() })
  })
  await page.goto('staging/practice/')
  await main(page).getByLabel('Career stage').selectOption({ label: 'Student' })
  await main(page).getByLabel('Role').selectOption({ label: 'Frontend' })
  return writer
}
const agree = 'I am 18 or older, and I agree that my voice is sent to ElevenLabs.'
async function speak(page: Page) {
  await button(page, 'Speak').click()
  await expect(page.getByText('Listening')).toBeVisible()
  await page.waitForTimeout(3000)
  await button(page, 'Stop speaking').click()
}

test('ElevenLabs writes speech down only after an adult agrees, in a guided interview too', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright does not show WebKit’s request bodies made of blobs')
  const writer = await setUp(page, ['I built a shop page.'])
  const models: string[] = []
  page.on('request', (r) => { if (r.url().includes('/speech/')) models.push(r.url()) })
  await expect(main(page).getByLabel('On this device')).toBeChecked()
  await main(page).getByLabel('Online, with ElevenLabs').check({ force: true })
  await expect(page.getByText('ElevenLabs may keep it and use it')).toBeVisible()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0)
  await button(page, 'Start').click()
  await expect(page.getByText('Tick the box about your age and your voice')).toBeVisible()
  await main(page).getByLabel(agree).check()
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/online-${test.info().project.name}.png`, fullPage: true })
  await button(page, 'Start').click()
  await expect(page.getByText('Question 1 of')).toBeVisible()
  await speak(page)
  await expect(page.getByLabel('Your answer')).toHaveValue('I built a shop page.')
  expect(writer.heard).toHaveLength(1)
  expect(writer.heard[0]?.language).toBe('en')
  expect(writer.heard[0]?.bytes).toBeGreaterThan(64_000)
  // The 48 MB model is not needed.
  expect(models).toEqual([])
})

test('when ElevenLabs fails, what was said is kept and can be tried again', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright does not show WebKit’s request bodies made of blobs')
  await setUp(page, [new Error('down'), 'I built a shop page.'])
  await main(page).getByLabel('Online, with ElevenLabs').check({ force: true })
  await main(page).getByLabel(agree).check()
  await button(page, 'Start').click()
  await expect(page.getByText('Question 1 of')).toBeVisible()
  await speak(page)
  await expect(page.getByText('ElevenLabs could not write that down.')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Use this device/ })).toBeVisible()
  await button(page, 'Try again').click()
  await expect(page.getByLabel('Your answer')).toHaveValue('I built a shop page.')
})

test('a site without a service offers no online voice', async ({ page }) => {
  await page.goto('practice/')
  await expect(button(page, 'Start')).toBeVisible()
  await expect(main(page).getByLabel('Online, with ElevenLabs')).toHaveCount(0)
  await expect(page.locator('meta[http-equiv=Content-Security-Policy]')).not.toHaveAttribute('content', /interviewer\.example/)
})

test('questions are read by their recordings', async ({ page, request, browserName }) => {
  const list = await request.get('voice/list.json')
  test.skip(!list.ok(), 'The questions of this site were not recorded. See docs/self-hosting.md')
  test.skip(browserName === 'webkit', 'WebKit on Linux may have no MP3 decoder')
  await page.goto('practice/')
  await main(page).getByLabel('Career stage').selectOption({ label: 'Student' })
  await main(page).getByLabel('Role').selectOption({ label: 'Frontend' })
  await button(page, 'Start').click()
  const played = page.waitForResponse((r) => /\/voice\/[0-9a-f]{16}\.mp3$/.test(r.url()))
  await button(page, 'Read it to me').click()
  expect((await played).ok()).toBe(true)
  await expect(button(page, 'Read it to me')).toBeVisible({ timeout: 30_000 })
})
