import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

// Chromium can play a recording as if it were a microphone. Other browsers get a stand-in that plays
// it, so their sound, worker and model are real, but their permission step is not. The recording is the public-domain
// line "And so, my fellow Americans: ask not what your country can do for you".
const recording = new URL('./files/speech.wav', import.meta.url).pathname
const executablePath = process.env.PW_CHROMIUM_PATH
test.use({
  // A test normally gets a private window, and WebKit's private windows forget stored files at each
  // reload. An ordinary window keeps them, and that is what is tested here.
  context: async ({ context, playwright, browserName, baseURL, viewport, userAgent, isMobile, hasTouch, deviceScaleFactor }, use, info) => {
    if (browserName !== 'webkit') { await use(context); return }
    const ordinary = await playwright.webkit.launchPersistentContext(info.outputPath('window'), {
      viewport, ...(baseURL ? { baseURL } : {}), ...(userAgent ? { userAgent } : {}), ...(deviceScaleFactor ? { deviceScaleFactor } : {}), isMobile, hasTouch,
    })
    await use(ordinary)
    await ordinary.close()
  },
  launchOptions: async ({ browserName }, use) => {
    await use(browserName !== 'chromium' ? {} : { ...(executablePath ? { executablePath } : {}), args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${recording}%noloop`] })
  },
})
test.beforeEach(async ({ page, browserName }) => {
  if (browserName === 'chromium') return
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
test.setTimeout(90_000)

const main = (page: Page) => page.getByRole('main')
const speak = (page: Page) => main(page).getByRole('button', { name: 'Speak', exact: true })
async function begin(page: Page) {
  await page.goto('practice/')
  await expect(main(page).getByRole('button', { name: 'Start', exact: true })).toBeVisible()
  // In CI a missing model is a failure, or nobody would notice that voice is no longer tested.
  test.skip(!process.env.CI && await speak(page).count() === 0, 'This site was built without the speech model')
  await main(page).getByLabel('Career stage').selectOption({ label: 'Student' })
  await main(page).getByLabel('Target role').selectOption({ label: 'Frontend' })
  await main(page).getByRole('button', { name: 'Start', exact: true }).click()
  await expect(page.getByLabel('Your answer')).toBeVisible()
}

test('speech becomes text on this device, after what was typed, and is sent nowhere', async ({ page, baseURL }) => {
  const asked: string[] = []
  page.on('request', (r) => { if (!r.url().startsWith('blob:')) asked.push(`${r.method()} ${r.url()}`) })
  await begin(page)
  await page.getByLabel('Your answer').fill('Typed first.')
  await speak(page).click()
  await expect(page.getByText('Listening')).toBeVisible()
  await page.waitForTimeout(12_500)
  // Sending while still speaking waits for the last words.
  const started = Date.now()
  await main(page).getByRole('button', { name: 'Send answer' }).click()
  await expect(page.getByText('Question 2 of')).toBeVisible({ timeout: 20_000 })
  console.log(`Last words written after ${Date.now() - started} ms`)
  await main(page).getByRole('button', { name: 'Pause' }).click()
  await main(page).getByRole('button', { name: 'Finish now' }).click()
  // The model now and then hears "your country" as "you are country".
  await expect(page.getByText(/^Typed first\. .*fellow Americans.*ask not what you(r| are) country can do for you.*what you can do for your country/i)).toBeVisible()
  expect(asked.filter((a) => !/^(GET|HEAD) /.test(a) || !a.includes(` ${new URL(baseURL ?? '').origin}/`))).toEqual([])
  // Each part of the model is fetched once, then kept.
  const model = asked.filter((a) => a.startsWith('GET') && a.includes('/speech/'))
  expect(model.length).toBe(new Set(model).size)
  await page.reload()
  asked.length = 0
  await main(page).getByRole('button', { name: 'Practise again' }).click()
  await speak(page).click()
  await expect(page.getByText('Listening')).toBeVisible()
  await page.waitForTimeout(3000)
  expect(asked.filter((a) => a.includes('/speech/'))).toEqual([])
})

test('a refused microphone and a missing model are explained, and lose nothing', async ({ page, context }) => {
  await context.route('**/speech/**', (r) => r.abort())
  await begin(page)
  await speak(page).click()
  await expect(page.getByText('Listening')).toBeVisible()
  await page.waitForTimeout(6000)
  await main(page).getByRole('button', { name: 'Send answer' }).click()
  await expect(page.getByText('The speech part did not work.')).toBeVisible()
  await expect(page.getByText('Question 1 of')).toBeVisible()
  await context.unroute('**/speech/**')
  await main(page).getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByLabel('Your answer')).toHaveValue(/fellow American/i, { timeout: 20_000 })

  await page.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', 'NotAllowedError')) })
  await speak(page).click()
  await expect(page.getByText('The browser is not letting this site use the microphone.')).toBeVisible()
  // Firefox never starts sound on a computer with no sound device.
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.resolve(new AudioContext().createMediaStreamDestination().stream)
    AudioContext.prototype.resume = () => new Promise(() => {})
  })
  await speak(page).click()
  await expect(page.getByText('No microphone could be started.')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByLabel('Your answer')).toHaveValue(/fellow American/i)
})

test('a pause turns the microphone off and keeps the last words', async ({ page }) => {
  await page.addInitScript(() => {
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = async (wanted) => {
      const stream = await real(wanted)
      Object.assign(window, { microphone: stream.getTracks()[0] })
      return stream
    }
  })
  const microphone = () => page.evaluate(() => (window as unknown as { microphone: MediaStreamTrack }).microphone.readyState)
  await begin(page)
  await speak(page).click()
  await expect(page.getByText('Listening')).toBeVisible()
  await page.waitForTimeout(5000)
  expect(await microphone()).toBe('live')
  await main(page).getByRole('button', { name: 'Pause' }).click()
  expect(await microphone()).toBe('ended')
  await main(page).getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByLabel('Your answer')).toHaveValue(/fellow American/i, { timeout: 20_000 })
})
