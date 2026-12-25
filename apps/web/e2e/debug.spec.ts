import { expect, test } from '@playwright/test'

for (const clock of [true, false]) for (const how of ['force', 'label'] as const) {
  test(`tap ${how} ${clock ? 'fixed' : 'real'} clock`, async ({ page }, info) => {
    if (clock) await page.clock.setFixedTime('2026-12-25T18:00:00Z')
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message))
    page.on('crash', () => console.log('CRASH'))
    const press = (name: string) => page.getByRole('main').getByRole('button', { name, exact: true }).click()
    await page.goto('profile/')
    await press('I’ll pick my skills')
    await press('3 to 7 years')
    await press('Backend')
    const box = page.getByRole('checkbox', { name: 'Go', exact: true })
    await page.evaluate(() => {
      const seen: string[] = []
      Object.assign(window, { seen })
      for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click', 'change']) addEventListener(type, (e) => {
        const at = e.target as HTMLElement
        seen.push(`${type}@${Math.round(performance.now())}:${at.tagName}:${(at.closest('label,button')?.textContent ?? '').slice(0, 20)}:y${Math.round(scrollY)}`)
      }, true)
    })
    const started = Date.now()
    try {
      if (how === 'force') await box.check({ force: true, timeout: 5000 })
      else { await page.locator('label').filter({ has: box }).click({ timeout: 5000 }); await expect(box).toBeChecked({ timeout: 5000 }) }
    } catch (error) {
      const answer = await Promise.race([
        page.evaluate(() => JSON.stringify({ seen: (window as unknown as { seen: string[] }).seen, y: scrollY, dialog: !!document.querySelector('dialog[open]'), focus: document.activeElement?.outerHTML.slice(0, 80), checked: [...document.querySelectorAll('main input:checked')].map((i) => i.parentElement?.textContent) })),
        new Promise((r) => setTimeout(() => r('PAGE DOES NOT ANSWER'), 4000)),
      ])
      console.log('MISS', info.title, Date.now() - started, 'ms', String(answer), '|', String(error).split('\n')[0])
      throw error
    }
  })
}
