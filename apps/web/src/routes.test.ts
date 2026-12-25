import { expect, it } from 'vitest'
import { parseRoute, pathTo } from './routes.ts'

it.each([
  ['/', 'en', 'home'], ['/hi/', 'hi', 'home'], ['/hi', 'hi', 'home'], ['/settings', 'en', 'settings'],
  ['/hi/privacy/', 'hi', 'privacy'], ['/nope/', 'en', 'missing'], ['/hi/nope', 'hi', 'missing'],
])('%s is %s %s', (path, language, page) => expect(parseRoute(path)).toEqual({ language, page }))

it('round-trips every page', () => {
  for (const language of ['en', 'hi'] as const)
    for (const page of ['home', 'privacy', 'settings'] as const)
      expect(parseRoute(pathTo(language, page))).toEqual({ language, page })
})
