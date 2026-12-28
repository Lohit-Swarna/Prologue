import { expect, it } from 'vitest'
import { parseRoute, pathTo, pathToJob } from './routes.ts'

it.each([
  ['/', 'en', 'home'], ['/hi/', 'hi', 'home'], ['/hi', 'hi', 'home'], ['/settings', 'en', 'settings'],
  ['/hi/privacy/', 'hi', 'privacy'], ['/nope/', 'en', 'missing'], ['/assistant/', 'en', 'missing'], ['/hi/nope', 'hi', 'missing'],
])('%s is %s %s', (path, language, page) => expect(parseRoute(path)).toMatchObject({ language, page }))

it('round-trips every page', () => {
  for (const language of ['en', 'hi'] as const)
    for (const page of ['home', 'browse', 'saved', 'privacy', 'settings'] as const)
      expect(parseRoute(pathTo(language, page))).toMatchObject({ language, page })
})

it('reads a job address', () => {
  expect(parseRoute(pathToJob('hi', 'lever-a.b-1'))).toEqual({ language: 'hi', page: 'job', jobId: 'lever-a.b-1' })
  expect(parseRoute('/jobs/').page).toBe('browse')
  expect(parseRoute('/jobs/a/b/').page).toBe('missing')
})
