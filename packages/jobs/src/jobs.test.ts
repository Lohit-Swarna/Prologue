import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { adapters, buildPages, decodeEntities, dedupe, extractFrom, failingTooLong, htmlToText, latestFirst, normalise, readSources, shardOf, updateSource, type Company, type FirstPage, type Job, type Platform, type RawJob, type SourceState } from './index.ts'

const fixture = (p: Platform): unknown => JSON.parse(readFileSync(new URL(`../fixtures/${p}.json`, import.meta.url), 'utf8'))
const now = '2026-12-25T15:00:00.000Z'
const acme: Company = { name: 'Acme', platform: 'lever', board: 'acme' }
const raw = (over: Partial<RawJob> = {}): RawJob => ({ sourceId: '1', title: 'Software Engineer', locations: ['Pune, India'], remote: false, text: 'React', url: 'https://x.test/1', postedAt: '2026-12-20T00:00:00.000Z', pay: null, ...over })
const make = (over: Partial<RawJob> = {}, firstSeen = now): Job => {
  const job = normalise(raw(over), acme, firstSeen, now)
  if (!job) throw new Error('not tech')
  return job
}

describe.each(['greenhouse', 'lever', 'ashby'] as const)('%s, recorded response', (platform) => {
  const jobs = adapters[platform].parse(fixture(platform))
  it('reads every job', () => {
    expect(jobs.length).toBeGreaterThan(2)
    for (const j of jobs) {
      expect(j.title && j.sourceId && j.locations.length).toBeTruthy()
      expect(j.url).toMatch(/^https:/)
      expect(j.postedAt).toMatch(/^20\d\d-.*Z$/)
      expect(j.text).not.toMatch(/<\/?(p|div|li|strong)\b/)
    }
  })
  it('rejects an unexpected response', () => expect(() => adapters[platform].parse({ error: 'no' })).toThrow())
  it('escapes the board name', () => expect(adapters[platform].url('a/b')).toContain('a%2Fb'))
})

describe('source details', () => {
  const lever = { id: '1', text: 'Dev', hostedUrl: 'https://x.test', categories: { location: 'multiple' }, country: 'IN' }
  it('Lever: country, pay and missing dates', () => {
    const [j] = adapters.lever.parse([{ ...lever, workplaceType: 'remote', salaryRange: { min: 1000, max: 2000, currency: 'INR', interval: 'per-month-salary' } }])
    expect(j).toMatchObject({ locations: ['India'], remote: true, postedAt: null, pay: 'INR 1,000 to 2,000 a month' })
    expect(adapters.lever.parse([{ ...lever, categories: { location: 'Pune, India' }, salaryRange: { min: 5, max: 5, currency: 'USD', interval: 'other' } }])[0]).toMatchObject({ locations: ['Pune, India'], pay: 'USD 5' })
  })
  const ashby = { id: '1', title: 'Dev', jobUrl: 'https://x.test' }
  it('Ashby: pay only when public, unlisted jobs dropped, hybrid is not remote', () => {
    const compensation = { compensationTierSummary: '$1' }
    const parse = (j: object) => adapters.ashby.parse({ jobs: [{ ...ashby, ...j }] })
    expect(parse({ compensation })[0]?.pay).toBeNull()
    expect(parse({ compensation, shouldDisplayCompensationOnJobPostings: true })[0]?.pay).toBe('$1')
    expect(parse({ shouldDisplayCompensationOnJobPostings: true })[0]?.pay).toBeNull()
    expect(parse({ isListed: false })).toEqual([])
    expect(parse({ isRemote: true, workplaceType: 'Hybrid' })[0]?.remote).toBe(false)
    expect(parse({ isRemote: true })[0]?.remote).toBe(true)
  })
  it('Greenhouse: no place and a bad date', () => {
    expect(adapters.greenhouse.parse({ jobs: [{ id: 1, title: 'Dev', absolute_url: 'https://x.test', first_published: 'soon' }] })[0]).toMatchObject({ locations: [], postedAt: null })
  })
  it('refuses a link that is not https', () => {
    expect(() => adapters.greenhouse.parse({ jobs: [{ id: 1, title: 'Dev', absolute_url: 'javascript:alert(1)' }] })).toThrow()
  })
})

describe('text', () => {
  it('removes markup and scripts', () => expect(htmlToText('<p>Hi&nbsp;<b>you</b></p><script>alert(1)</script><!-- x --><li>One</li>')).toBe('Hi you\nOne'))
  it('decodes entities safely', () => expect(decodeEntities('&amp; &#39; &#x41; &nope; &#0; &#xD800;')).toBe("& ' A &nope;    "))
  it('starts the extract at the role', () => expect(extractFrom('We are great.\nAbout the role\nBuild things.')).toBe('Build things.'))
  it('cuts long text at a word', () => {
    const cut = extractFrom('word '.repeat(200))
    expect(cut.length).toBeLessThanOrEqual(321)
    expect(cut).toMatch(/word…$/)
  })
})

describe('normalise', () => {
  it('drops jobs that are not tech', () => expect(normalise(raw({ title: 'Account Executive' }), acme, now, now)).toBeNull())
  it('does not trust a date in the future', () => expect(make({ postedAt: '2027-01-01T00:00:00.000Z' }).postedAt).toBeNull())
  it('merges reposts and keeps the earliest', () => {
    const jobs = [make({ sourceId: '2' }), make({ sourceId: '1', title: 'Software  Engineer ', postedAt: '2026-12-01T00:00:00.000Z' }), make({ sourceId: '3', locations: ['Delhi'] }), make({ sourceId: '4' })]
    expect(dedupe(jobs).map((j) => j.id)).toEqual(['lever-acme-1', 'lever-acme-3'])
  })
  it('sorts by the source date, or first seen, latest first', () => {
    const jobs = [make({ sourceId: 'a' }), make({ sourceId: 'b', postedAt: null }), make({ sourceId: 'c' })].sort(latestFirst)
    expect(jobs.map((j) => j.id.slice(-1))).toEqual(['b', 'a', 'c'])
  })
})

describe('updateSource', () => {
  const post = (id: string) => ({ id, text: 'Software Engineer', hostedUrl: 'https://x.test', categories: { location: `Pune ${id}` } })
  const later = '2026-12-28T15:00:00.000Z'
  it('keeps first seen, and removes jobs the source no longer lists', async () => {
    const one = await updateSource(acme, null, async () => [post('1'), post('2')], now)
    const two = await updateSource(acme, one, async () => [post('2'), post('3')], later)
    expect(two.jobs.map((j) => [j.id, j.firstSeen])).toEqual([['lever-acme-2', now], ['lever-acme-3', later]])
  })
  it('keeps the last good jobs through a failure, and notices after three days', async () => {
    const good = await updateSource(acme, null, async () => [post('1')], now)
    const bad = await updateSource(acme, good, async () => { throw new Error('HTTP 500\nmore') }, now)
    expect(bad).toMatchObject({ jobs: good.jobs, lastSuccess: now, failingSince: now, error: 'HTTP 500' })
    const still = await updateSource(acme, bad, async () => { throw 'odd' }, later)
    expect(still).toMatchObject({ failingSince: now, error: 'Unknown error' })
    expect([failingTooLong(good, later), failingTooLong(bad, now), failingTooLong(still, later)]).toEqual([false, false, true])
    expect((await updateSource(acme, still, async () => [], later)).failingSince).toBeNull()
  })
})

describe('buildPages', () => {
  const state = (jobs: Job[]): SourceState => ({ lastSuccess: now, failingSince: null, error: null, jobs })
  it('writes nothing before the first success', () => expect(buildPages([{ ...state([]), lastSuccess: null }])).toEqual({}))
  it('splits the list, and keeps links and extracts apart', () => {
    const local = Array.from({ length: 501 }, (_, i) => make({ sourceId: `l${i}`, locations: [`Pune ${i}`] }))
    const pages = buildPages([state(local), state([make({ sourceId: 'far', locations: ['Berlin'] })]), { ...state([]), lastSuccess: null }])
    const first = pages['first.json'] as FirstPage
    expect(first.meta).toEqual({ updatedAt: now, local: { count: 501, files: 2 }, elsewhere: { count: 1, files: 1 }, companies: 2 })
    expect(first.jobs).toHaveLength(25)
    expect(first.jobs[0]).not.toHaveProperty('url')
    expect(pages[`detail-${shardOf('lever-acme-far')}.json`]).toHaveProperty('lever-acme-far.url')
  })
})

describe('sources.yaml', () => {
  it('lists at least 40 companies', () => expect(readSources().companies.length).toBeGreaterThanOrEqual(40))
  it('refuses a repeated board', () => {
    const line = '  - { name: A, platform: lever, board: a, checked: 2026-01-01 }\n'
    const file = path.join(mkdtempSync(path.join(tmpdir(), 'sources-')), 's.yaml')
    writeFileSync(file, `platforms:\n  greenhouse: &t { terms: "https://x.test", termsChecked: 2026-01-01 }\n  lever: *t\n  ashby: *t\ncompanies:\n${line}${line}`)
    expect(() => readSources(pathToFileURL(file))).toThrow('lists lever-a twice')
  })
})
