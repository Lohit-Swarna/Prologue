import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { adapters, buildPages, decodeEntities, dedupe, dueNow, extractFrom, failingTooLong, htmlToText, latestFirst, normalise, readSources, shardOf, updateSource, withoutRepeats, type Company, type FirstPage, type Job, type JobSummary, type Platform, type RawJob, type SourceState } from './index.ts'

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

describe('SmartRecruiters', () => {
  const recorded = fixture('smartrecruiters') as { list: { totalFound: number; content: { id: string; name: string; releasedDate: string }[] }; detail: { id: string } }
  const board: Company = { name: 'Acme', platform: 'smartrecruiters', board: 'acme' }
  const item = (id: string, over = {}) => ({ id, name: 'Software Engineer', releasedDate: '2026-12-20T00:00:00.000Z', location: { city: `Town ${id}`, country: 'in' }, ...over })
  const detail = (text = '<p>React</p>') => ({ postingUrl: 'https://x.test/1', jobAd: { sections: { jobDescription: { title: 'Job', text } } } })
  /** Answers like the real service, and records which jobs' details were asked for. */
  const service = (items: object[], asked: string[] = [], answer: (id: string) => unknown = () => detail()) => async (url: string) => {
    const { pathname, searchParams } = new URL(url)
    const id = /postings\/(.+)$/.exec(pathname)?.[1]
    if (id) { asked.push(id); return answer(id) }
    const offset = Number(searchParams.get('offset'))
    return { offset, totalFound: items.length, content: items.slice(offset, offset + 100) }
  }

  it('reads a recorded list and job', () => {
    const jobs = adapters.smartrecruiters.parse(recorded.list)
    expect(jobs).toHaveLength(recorded.list.totalFound)
    for (const j of jobs) expect(j).toMatchObject({ locations: [expect.stringMatching(/India$/)], postedAt: expect.stringMatching(/^20\d\d-.*Z$/) })
    const read = adapters.smartrecruiters.detail?.parse(recorded.detail)
    expect(read?.url).toMatch(/^https:\/\/jobs\.smartrecruiters\.com\//)
    expect(read?.text.length).toBeGreaterThan(200)
    expect(read?.text).not.toMatch(/<\/?(p|div|li|strong)\b/)
  })
  it('reads every page, and asks for details of tech jobs only', async () => {
    const asked: string[] = []
    const items = [...Array.from({ length: 149 }, (_, i) => item(`j${i}`)), item('sales', { name: 'Account Executive' })]
    const state = await updateSource(board, null, service(items, asked), now)
    expect([state.error, state.jobs.length, asked.length, asked.includes('sales')]).toEqual([null, 149, 149, false])
    expect(state.jobs[0]).toMatchObject({ url: 'https://x.test/1', skills: ['react'], countries: ['in'] })
  })
  it('asks again only for jobs that are new or were posted again', async () => {
    const first = await updateSource(board, null, service([item('a'), item('b')]), '2026-12-21T00:00:00.000Z')
    const asked: string[] = []
    const second = await updateSource(board, first, service([item('a'), item('b', { releasedDate: '2026-12-24T00:00:00.000Z' }), item('c')], asked), now)
    expect(asked.sort()).toEqual(['b', 'c'])
    expect(Object.fromEntries(second.jobs.map((j) => [j.id.slice(-1), j.firstSeen.slice(0, 10)]))).toEqual({ a: '2026-12-21', b: '2026-12-21', c: '2026-12-25' })
  })
  it('places jobs that were saved before there were other countries', async () => {
    const saved = await updateSource(board, null, service([item('a', { location: { city: 'Tokyo', country: 'jp' } })]), now)
    const old = { ...saved, jobs: saved.jobs.map(({ countries: _c, open: _o, ...job }) => ({ ...job, india: false }) as unknown as Job) }
    const again = [await updateSource(board, old, service([item('a')]), now), await updateSource(board, old, async () => { throw new Error('down') }, now)]
    for (const { jobs } of again) expect(jobs[0]).toMatchObject({ countries: ['jp'], open: false })
  })
  it('skips a job closed since the list was read, and keeps the last good jobs through other failures', async () => {
    const fail = (message: string) => (id: string) => { if (id === 'b') throw new Error(message); return detail() }
    const good = await updateSource(board, null, service([item('a'), item('b')], [], fail('HTTP 404')), now)
    expect(good.jobs.map((j) => j.id)).toEqual(['smartrecruiters-acme-a'])
    expect(await updateSource(board, good, service([item('a'), item('b')], [], fail('HTTP 500')), now)).toMatchObject({ error: 'HTTP 500', jobs: good.jobs })
  })
})

describe('Himalayas', () => {
  const recorded = fixture('himalayas') as { jobs: Record<string, unknown>[] }
  const india: Company = { name: 'Himalayas, India', platform: 'himalayas', board: 'in', home: 'in' }
  const item = (slug: string, over = {}) => ({ guid: `https://himalayas.app/companies/acme/jobs/${slug}`, title: 'Software Engineer', companyName: 'Acme', companySlug: 'acme', applicationLink: `https://himalayas.app/companies/acme/jobs/${slug}?utm_source=api`, description: '<p>React</p>', employmentType: 'Full Time', locationRestrictions: ['India'], pubDate: 1766700000, ...over })
  const read = (first: object[], entry: object[] = []) => updateSource(india, null, async (url) => ({ jobs: url.includes('page=1') && !url.includes('page=10') ? (url.includes('Intern') ? first : entry) : [] }), now)

  it('reads recorded jobs, names who is hiring, and keeps their link as it is', async () => {
    const { jobs, error } = await read(recorded.jobs)
    expect(error).toBeNull()
    expect(jobs.length).toBeGreaterThan(3)
    for (const j of jobs) expect(j).toMatchObject({ remote: true, source: 'himalayas', countries: expect.arrayContaining(['in']), url: expect.stringMatching(/^https:\/\/himalayas\.app\/.*utm_source=api$/), id: expect.stringMatching(/^[\w.-]+$/) })
    expect(jobs.map((j) => j.company)).toContain('Datawise')
    // One of them names over a hundred countries.
    expect(Math.max(...jobs.map((j) => j.places.length))).toBeLessThanOrEqual(6)
    expect(jobs.find((j) => j.company === 'Binance')).toMatchObject({ places: ['India'] })
  })
  it('reads every page of internships, then of entry-level jobs, and knows when to stop', async () => {
    const asked: string[] = []
    const state = await updateSource(india, null, async (url) => { const q = new URL(url).searchParams; asked.push(`${q.get('employment_type') ?? q.get('seniority')} ${q.get('page')}`); return { jobs: Number(q.get('page')) < 3 || q.has('seniority') ? [item(`j${q.get('page')}`)] : [] } }, now)
    expect(asked.slice(0, 4)).toEqual(['Intern 1', 'Intern 2', 'Intern 3', 'Entry-level 1'])
    expect(asked).toHaveLength(13)
    expect(state.jobs).toHaveLength(10)
  })
  it('trusts what the job itself says about stage before the label', async () => {
    const { jobs } = await read([item('a', { employmentType: 'Intern' })], [item('b'), item('c', { description: 'At least 5 years of experience' })])
    expect(jobs.map((j) => j.stage)).toEqual(['intern', 'fresher', 'mid'])
  })
  it('gives pay only when it is stated, and drops expired jobs', async () => {
    const pay = (over: object) => adapters.himalayas.parse({ jobs: [item('a', over)] })[0]?.pay
    expect([pay({ minSalary: 15000, maxSalary: 25000, currency: 'INR', salaryPeriod: 'monthly' }), pay({ minSalary: 5, maxSalary: 5, currency: 'USD', salaryPeriod: 'hourly' }), pay({ minSalary: 5 }), pay({ minSalary: 5, currency: 'USD', salaryPeriod: 'odd' })])
      .toEqual(['INR 15,000 to 25,000 a month', 'USD 5 an hour', null, null])
    expect((await read([item('a', { expiryDate: 1766000000 }), item('b', { expiryDate: 1999999999, locationRestrictions: null, pubDate: null })])).jobs).toMatchObject([{ open: true, postedAt: null }])
  })
  it('is read a few countries at a time, and not again for six hours', () => {
    const boards = ['in', 'jp', 'es', 'mx', 'de'].map((board): Company => ({ ...india, board }))
    const last: Record<string, string> = { in: '2026-12-25T10:00:00.000Z', jp: '2026-12-25T08:00:00.000Z', es: '2026-12-25T07:00:00.000Z' }
    const due = dueNow([acme, ...boards], (c) => ({ lastSuccess: last[c.board] ?? null, failingSince: null, error: null, jobs: [] }), now)
    expect(due.map((c) => c.board)).toEqual(['acme', 'es', 'mx', 'de'])
  })
  it('gives way to the company’s own board', () => {
    const listed = { ...make({ locations: ['India'] }), id: 'h', source: 'himalayas' as const }
    expect(withoutRepeats([make(), listed, { ...listed, id: 'other', company: 'Zed' }]).map((j) => j.id)).toEqual(['lever-acme-1', 'other'])
  })
})

describe('source details', () => {
  const lever = { id: '1', text: 'Dev', hostedUrl: 'https://x.test', categories: { location: 'multiple' }, country: 'IN' }
  it('Lever: country, pay and missing dates', () => {
    const [j] = adapters.lever.parse([{ ...lever, workplaceType: 'remote', salaryRange: { min: 1000, max: 2000, currency: 'INR', interval: 'per-month-salary' } }])
    expect(j).toMatchObject({ locations: ['India'], remote: true, postedAt: null, pay: 'INR 1,000 to 2,000 a month' })
    expect(adapters.lever.parse([{ ...lever, categories: { location: 'Pune, India' }, salaryRange: { min: 5, max: 5, currency: 'USD', interval: 'other' } }])[0]).toMatchObject({ locations: ['Pune, India'], pay: 'USD 5' })
  })
  const ashby = { id: '1', title: 'Dev', jobUrl: 'https://x.test' }
  it('Lever: any country, and a wrong code', () => {
    const place = (country: string) => adapters.lever.parse([{ ...lever, country }])[0]?.locations
    expect([place('JP'), place('ZZZ')]).toEqual([['Japan'], []])
  })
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
  it('can read jobs saved before there were other countries', () => {
    const { countries: _c, open: _o, ...old } = make()
    expect((buildPages([state([old as Job])])['first.json'] as FirstPage).meta.lists.in?.here).toBe(1)
  })
  it('leaves out jobs over two weeks old', () => {
    const pages = buildPages([state([make({ sourceId: 'new' }), make({ sourceId: 'old', title: 'Old Engineer', postedAt: '2026-12-10T00:00:00.000Z' })])])
    expect((pages['all-0.json'] as JobSummary[]).map((j) => j.id)).toEqual(['lever-acme-new'])
  })
  it('splits the list, and keeps links and extracts apart', () => {
    const local = Array.from({ length: 501 }, (_, i) => make({ sourceId: `l${i}`, locations: [`Pune ${i}`] }))
    const far = [make({ sourceId: 'far', locations: ['Berlin'] }), make({ sourceId: 'open', locations: ['Remote'], postedAt: '2026-12-24T00:00:00.000Z' })]
    const pages = buildPages([state(local), state(far), { ...state([]), lastSuccess: null }])
    const first = pages['first.json'] as FirstPage
    expect(first.meta).toEqual({ updatedAt: now, lists: { in: { count: 502, files: 2, here: 501 }, de: { count: 2, files: 1, here: 1 }, other: { count: 1, files: 1, here: 0 }, all: { count: 503, files: 2, here: 503 } }, companies: 2 })
    // A country's own jobs come first, even when an open one is newer.
    expect((pages['de-0.json'] as JobSummary[]).map((j) => j.id)).toEqual(['lever-acme-far', 'lever-acme-open'])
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
