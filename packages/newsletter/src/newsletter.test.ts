import { solve } from '@prologue/core'
import type { FirstPage, JobSummary } from '@prologue/jobs/types'
import { describe, expect, it } from 'vitest'
import { digestMail, MOST_JOBS, personToken, jobReader, pickJobs, serveNewsletter, type Choices, type Mail, type NewsletterService } from './index.ts'
import { fakeSubscribers } from './fakes.ts'
import { readWebhook, resend } from './resend.ts'

const NOW = Date.parse('2026-12-25T10:00:00Z')
const SITE = 'https://site.example/Prologue/'
const job = (id: string, change: Partial<JobSummary> = {}): JobSummary => ({
  id, title: `Junior React Developer ${id}`, company: 'Acme', role: 'frontend', stage: 'fresher', countries: ['in'], open: false,
  places: ['Bengaluru, India'], remote: false, skills: ['react', 'typescript', 'css'], salary: null, internship: false, postedAt: '2026-12-24T10:00:00Z', firstSeen: '2026-12-24T11:00:00Z', ...change,
} as JobSummary)
const choices: Choices = { skills: ['react', 'typescript'], stage: 'fresher', home: 'in', cities: ['bengaluru'], remote: false, every: 'week' }

function setUp(jobs: JobSummary[] = [job('a'), job('b')]) {
  const store = fakeSubscribers(() => NOW)
  const mails: Mail[] = []
  const logs: string[] = []
  let broken = false
  let now = NOW
  const service: NewsletterService = {
    subscribers: store.book, secret: 's'.repeat(32), timerKey: 't'.repeat(32), webhookSecret: `whsec_${btoa('webhook-key')}`, bits: 2, now: () => now, log: (e) => logs.push(e),
    mailer: { send: async (mail) => { if (broken) throw new Error('to someone@example.com'); mails.push(mail) } },
    letterhead: { brand: 'Prologue', site: SITE, service: 'https://api.example/newsletter', postal: null },
    fetch: (async (url: string) => Response.json(url.endsWith('first.json') ? { meta: { lists: { in: { count: jobs.length, files: 1, here: jobs.length }, other: { count: 0, files: 0, here: 0 } } }, jobs: [] } as unknown as FirstPage : jobs)) as unknown as typeof fetch,
  }
  const post = async (step: object, origin = 'https://site.example') => {
    const r = await serveNewsletter(new Request('https://api.example/newsletter', { method: 'POST', headers: { origin }, body: JSON.stringify(step) }), '203.0.113.7', service)
    const answer: Record<string, unknown> = { ...((await r.json()) as object), status: r.status }
    return answer
  }
  const ask = async (email = 'asha@example.com', more: object = {}) => {
    const { puzzle, bits } = await post({ step: 'hello' }) as unknown as { puzzle: string; bits: number }
    return post({ step: 'ask', puzzle, answer: await solve(puzzle, bits), email, language: 'en', choices, agreed: true, ...more })
  }
  const send = async (key = 't'.repeat(32)) => (await serveNewsletter(new Request('https://api.example/newsletter?send', { method: 'POST', headers: { 'x-timer-key': key } }), '', service))
  const tokenIn = (mail: Mail | undefined, name: string) => new RegExp(`#${name}=(\\S+)`).exec(mail?.text ?? '')?.[1] ?? ''
  const join = async () => { await ask(); const r = await post({ step: 'confirm', token: tokenIn(mails[0], 'confirm') }); return r.token as string }
  return { ...store, service, mails, logs, post, ask, send, tokenIn, join, breakMail: (b: boolean) => { broken = b }, wait: (ms: number) => { now += ms } }
}

describe('joining', () => {
  it('sends nothing but the question until the person confirms', async () => {
    const s = setUp()
    expect(await s.ask(' Asha@Example.com ')).toEqual({ status: 200, ok: true })
    expect(s.mails.map((m) => [m.to, m.subject])).toEqual([['asha@example.com', 'Do you want jobs by email?']])
    await s.send()
    expect(s.mails).toHaveLength(1)
    const done = await s.post({ step: 'confirm', token: s.tokenIn(s.mails[0], 'confirm') })
    expect(done).toMatchObject({ status: 200, email: 'asha@example.com', skills: ['react', 'typescript'], every: 'week' })
    expect(done).not.toHaveProperty('id')
    expect(await (await s.send()).json()).toEqual({ sent: 1, nothing: 0, failed: 0 })
    expect(s.asks[0]?.wording).toBe('1/en/week')
  })
  it('does not change, or tell about, an address that already gets jobs', async () => {
    const s = setUp()
    await s.join()
    expect(await s.ask('asha@example.com', { choices: { ...choices, skills: ['java'] } })).toEqual({ status: 200, ok: true })
    expect([...s.people.values()][0]?.skills).toEqual(['react', 'typescript'])
    expect(s.mails[1]?.text).toContain('already gets jobs')
    expect(s.mails[1]?.text).toContain('#change=')
  })
  it('refuses a missing consent, unknown skills, other sites, reused limits and wrong puzzles', async () => {
    const s = setUp()
    expect((await s.ask('asha@example.com', { agreed: false })).status).toBe(400)
    expect((await s.ask('asha@example.com', { choices: { ...choices, skills: ['<b>'] } })).status).toBe(400)
    expect((await s.ask('not an address')).status).toBe(400)
    expect((await s.ask('asha@example.com', { cv: 'text' })).status).toBe(400)
    expect((await s.ask('asha@example.com', { puzzle: 'made.up' })).refused).toBe('puzzle')
    expect((await s.post({ step: 'hello' }, 'https://evil.example')).refused).toBe('origin')
    expect((await s.post({ step: 'hello', long: 'x'.repeat(6000) })).status).toBe(400)
    for (let i = 0; i < 3; i++) await s.ask(`p${i}@example.com`)
    expect(await s.ask('p4@example.com')).toEqual({ status: 429, refused: 'visitor' })
  })
  it('never writes an address in the log', async () => {
    const s = setUp()
    s.breakMail(true)
    expect(await s.ask()).toEqual({ status: 502, refused: 'service' })
    expect(s.logs).toEqual(['ask: Error'])
  })
})

describe('links', () => {
  it('refuses changed, expired and wrong kinds of tokens', async () => {
    const s = setUp()
    const token = await s.join()
    const [body = '', signature = ''] = token.split('.')
    const other = btoa(atob(body.replaceAll('-', '+').replaceAll('_', '/')).replace(/"id":"."?/, '"id":"x')).replaceAll('=', '')
    for (const bad of [`${other}.${signature}`, `${body}.${signature.slice(0, -2)}AA`, body, '', s.tokenIn(s.mails[0], 'confirm')]) expect((await s.post({ step: 'read', token: bad })).refused).toBe('link')
    expect((await s.post({ step: 'confirm', token })).refused).toBe('link')
    s.wait(8 * 86_400_000)
    expect((await s.post({ step: 'confirm', token: s.tokenIn(s.mails[0], 'confirm') })).refused).toBe('link')
    s.wait(730 * 86_400_000)
    expect((await s.post({ step: 'read', token })).refused).toBe('link')
  })
  it('lets people see and change their choices without signing in', async () => {
    const s = setUp()
    const token = await s.join()
    expect(await s.post({ step: 'change', token, choices: { ...choices, every: 'day', skills: ['java'] } })).toMatchObject({ every: 'day', skills: ['java'] })
    expect(await s.post({ step: 'read', token })).toMatchObject({ status: 200, every: 'day' })
  })
  it('lets a mail program unsubscribe with one request, as its headers say', async () => {
    const s = setUp()
    await s.join()
    await s.send()
    const headers = s.mails[1]?.headers ?? {}
    expect(headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click')
    const url = /^<(https:.+)>$/.exec(headers['List-Unsubscribe'] ?? '')?.[1] ?? ''
    const opened = await serveNewsletter(new Request(url), '', s.service)
    expect(opened.status).toBe(303)
    expect(opened.headers.get('location')).toContain(`${SITE}email/#leave=`)
    expect(s.people.size, 'opening the address alone changes nothing').toBe(1)
    const left = await serveNewsletter(new Request(url, { method: 'POST', body: 'List-Unsubscribe=One-Click' }), '', s.service)
    expect(left.status).toBe(200)
    expect(s.people.size).toBe(0)
    expect([...s.blocked]).toEqual([[s.asks[0]?.address, 'left']])
    expect(s.asks[0]?.address).not.toContain('asha')
    expect((await serveNewsletter(new Request(`${url}x`, { method: 'POST' }), '', s.service)).status).toBe(400)
  })
  it('says so when someone has left already', async () => {
    const s = setUp()
    const token = await s.join()
    expect((await s.post({ step: 'leave', token })).status).toBe(200)
    expect((await s.post({ step: 'leave', token })).status).toBe(200)
    expect((await s.post({ step: 'read', token })).refused).toBe('gone')
    expect((await s.post({ step: 'change', token, choices })).refused).toBe('gone')
    expect((await s.post({ step: 'confirm', token: s.tokenIn(s.mails[0], 'confirm') })).refused).toBe('gone')
  })
})

describe('sending', () => {
  it('needs the timer key', async () => {
    const s = setUp()
    expect((await s.send('wrong')).status).toBe(403)
    expect((await serveNewsletter(new Request('https://api.example/newsletter?send', { method: 'POST' }), '', s.service)).status).toBe(403)
  })
  it('never sends the same email twice, and retries a failed one with the same jobs and key', async () => {
    const s = setUp()
    await s.join()
    s.breakMail(true)
    expect(await (await s.send()).json()).toEqual({ sent: 0, nothing: 0, failed: 1 })
    expect(s.logs).toEqual(['digest: Error'])
    s.breakMail(false)
    await s.send()
    await s.send()
    expect(s.mails).toHaveLength(2)
    expect(s.mails[1]?.key).toMatch(/^digest\/[\w-]{36}\/20261225100000$/)
    expect(s.mails[1]?.text.match(/\/jobs\//g)).toHaveLength(2)
  })
  it('sends nothing when nothing fits, or everything was sent before', async () => {
    const s = setUp([job('x', { skills: ['java'], role: 'backend' })])
    await s.join()
    expect(await (await s.send()).json()).toEqual({ sent: 0, nothing: 1, failed: 0 })
    expect(s.mails).toHaveLength(1)
    expect(pickJobs(choices, [job('a')], ['a'], NOW)).toEqual([])
    // Its terms allow a site, not passing jobs on.
    expect(pickJobs(choices, [job('a', { source: 'himalayas' })], [], NOW)).toEqual([])
  })
  it('picks at most ten, latest first, that suit the skills, stage and place', () => {
    const jobs = Array.from({ length: 14 }, (_, i) => job(`j${i}`, { postedAt: `2026-12-${String(10 + i)}T00:00:00Z` }))
    const found = pickJobs(choices, [...jobs, job('old', { postedAt: '2026-10-01T00:00:00Z' }), job('senior', { stage: 'senior' as JobSummary['stage'] }), job('far', { places: ['Mumbai, India'] })], ['j13'], NOW)
    expect(found).toHaveLength(MOST_JOBS)
    expect(found.slice(0, 2).map((f) => f.job.id)).toEqual(['j12', 'j11'])
    expect(found.some((f) => ['old', 'senior', 'far'].includes(f.job.id))).toBe(false)
  })
  it('looks only in the country someone chose, and reads each list once', async () => {
    const read: string[] = []
    const fetch = (async (url: string) => {
      const name = /jobs\/(.+)\.json$/.exec(url)?.[1] ?? ''
      read.push(name)
      return Response.json(name === 'first' ? { meta: { lists: { jp: { count: 1, files: 1, here: 1 }, other: { count: 1, files: 1, here: 0 } } }, jobs: [] } : [job(name)])
    }) as unknown as typeof globalThis.fetch
    const jobsFor = await jobReader(SITE, fetch)
    expect([await jobsFor('jp'), await jobsFor('jp'), await jobsFor('pe'), await jobsFor('other')].map((l) => l[0]?.id)).toEqual(['jp-0', 'jp-0', 'other-0', 'other-0'])
    expect(read).toEqual(['first', 'jp-0', 'other-0'])
    expect(pickJobs({ ...choices, home: 'jp' }, [job('a')], [], NOW)).toEqual([])
  })
  it('stops for good after a bounce or a complaint', async () => {
    const s = setUp()
    await s.join()
    const report = async (event: object, secret = 'webhook-key') => {
      const body = JSON.stringify(event)
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
      const time = String(NOW / 1000)
      const signature = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`m1.${time}.${body}`)))))
      return serveNewsletter(new Request('https://api.example/newsletter?report', { method: 'POST', body, headers: { 'svix-id': 'm1', 'svix-timestamp': time, 'svix-signature': `v1,AAAA v1,${signature}` } }), '', s.service)
    }
    const bounce = (type: string) => ({ type: 'email.bounced', data: { to: ['asha@example.com'], bounce: { type } } })
    expect((await report(bounce('Permanent'), 'guess')).status).toBe(403)
    expect((await report(bounce('Transient'))).status).toBe(200)
    expect(s.people.size).toBe(1)
    await report(bounce('Permanent'))
    expect(s.people.size).toBe(0)
    expect(await s.ask()).toEqual({ status: 200, ok: true })
    expect(s.mails, 'no email goes to it any more').toHaveLength(1)
    await report({ type: 'email.complained', data: { to: ['b@example.com'] } })
    expect([...s.blocked.values()]).toEqual(['bounced', 'complained'])
    expect(await readWebhook(new Request('https://a.example', { method: 'POST' }), '{}', 'whsec_AA==', NOW)).toBeNull()
  })
})

describe('the email', () => {
  it('shows each job in every language, and treats titles as plain text', async () => {
    const token = await personToken('s'.repeat(32), crypto.randomUUID(), NOW)
    const nasty = job('a', { title: '<img src=x>\nStop: https://evil.example', postedAt: null })
    for (const language of ['en', 'hi', 'es', 'pt', 'fr', 'de', 'ja'] as const) {
      const mail = digestMail({ brand: 'Prologue', site: SITE, service: 'https://api.example/newsletter', postal: 'Box 1' }, { email: 'a@example.com', language }, [{ job: nasty, matching: ['react'] }], token, NOW)
      expect(mail.html).not.toContain('<img')
      expect(mail.text).toContain('<img src=x> Stop: https://evil.example\nAcme, Bengaluru, India\n')
      for (const part of [mail.text, mail.html]) {
        expect(part).not.toMatch(/\{\w+\}/)
        for (const piece of ['React', 'Box 1', `${SITE}${language === 'en' ? '' : `${language}/`}jobs/a/`]) expect(part).toContain(piece)
      }
    }
  })
})

describe('Resend', () => {
  const mail: Mail = { to: 'a@example.com', subject: 's', text: 't', html: 'h', key: 'k' }
  const answer = (status: number, body: object) => {
    const calls: [string, RequestInit][] = []
    return { calls, mailer: resend({ apiKey: 'key', from: 'P <p@example.com>', fetch: ((url: string, init: RequestInit) => { calls.push([url, init]); return Promise.resolve(Response.json(body, { status })) }) as unknown as typeof fetch }) }
  }
  it('sends with a key that makes a second try harmless', async () => {
    const { calls, mailer } = answer(200, { id: '1' })
    await mailer.send({ ...mail, headers: { 'List-Unsubscribe': '<u>' } })
    expect(calls[0]?.[0]).toBe('https://api.resend.com/emails')
    expect(calls[0]?.[1].headers).toMatchObject({ 'idempotency-key': 'k', authorization: 'Bearer key' })
    expect(JSON.parse(calls[0]?.[1].body as string)).toMatchObject({ from: 'P <p@example.com>', to: ['a@example.com'], headers: { 'List-Unsubscribe': '<u>' } })
    await answer(409, { name: 'invalid_idempotent_request' }).mailer.send(mail)
  })
  it('fails without saying to whom', async () => {
    await expect(answer(409, { name: 'concurrent_idempotent_requests' }).mailer.send(mail)).rejects.toThrow('Email not sent')
    await expect(answer(422, { message: 'a@example.com is bad' }).mailer.send(mail)).rejects.toMatchObject({ name: 'Resend422', message: 'Email not sent' })
  })
})
