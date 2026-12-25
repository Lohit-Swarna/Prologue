import { allCities, homes, keyedHash, languages, personStages, proves, seal, unseal, visitorId } from '@prologue/core'
import { skills } from '@prologue/skills/names'
import { z } from 'zod'
import { pickJobs, jobReader, samePick } from './digest.ts'
import { confirmMail, digestMail, type Letterhead } from './mail.ts'
import { readWebhook } from './resend.ts'
import { rhythms, type Mailer, type Refusal, type Subscribers } from './types.ts'
import { WORDING } from './wording.ts'

export interface NewsletterService {
  subscribers: Subscribers
  mailer: Mailer
  /** Signs links and hides addresses. Changing it breaks the links in every email sent before. */
  secret: string
  /** What the timer must send, so that nobody else can start a run. */
  timerKey: string
  /** Signs what the mail service reports. Without it, reports are refused. */
  webhookSecret: string | null
  letterhead: Letterhead
  now: () => number
  log: (event: string) => void
  bits: number
  fetch?: typeof globalThis.fetch
}

const DAY = 24 * 60 * 60 * 1000
const PUZZLE = 10 * 60 * 1000
const MAX_BODY = 5000
const MAX_REPORT = 100_000
/** A run ends well within a function's time limit. The next one goes on. */
const EACH_RUN = 40

const token = z.string().max(1000)
const choices = z.strictObject({
  skills: z.array(z.string().max(60)).min(1).max(20).refine((list) => list.every((id) => skills.some((s) => s.id === id))),
  stage: z.enum(personStages).nullable(), home: z.enum(homes), cities: z.array(z.enum(allCities)).max(allCities.length), remote: z.boolean(), every: z.enum(rhythms),
})
const steps = z.discriminatedUnion('step', [
  z.strictObject({ step: z.literal('hello') }),
  z.strictObject({ step: z.literal('ask'), puzzle: z.string().max(600), answer: z.string().regex(/^\d{1,12}$/), email: z.string().max(200).trim().toLowerCase().pipe(z.email()), language: z.enum(languages), choices, agreed: z.literal(true) }),
  z.strictObject({ step: z.literal('confirm'), token }),
  z.strictObject({ step: z.literal('read'), token }),
  z.strictObject({ step: z.literal('change'), token, choices }),
  z.strictObject({ step: z.literal('leave'), token }),
])
const puzzleShape = z.object({ kind: z.literal('email-puzzle'), id: z.string(), until: z.number() })
const personShape = (kind: 'confirm' | 'person') => z.object({ kind: z.literal(kind), id: z.uuid(), until: z.number() })

const addressId = (secret: string, email: string) => keyedHash(secret, `email ${email.trim().toLowerCase()}`)
/** The link in an email works for two years, which is longer than anyone should wait to leave. */
export const personToken = (secret: string, id: string, now: number) => seal(secret, { kind: 'person', id, until: now + 730 * DAY })
const confirmToken = (secret: string, id: string, now: number) => seal(secret, { kind: 'confirm', id, until: now + 7 * DAY })

async function readText(request: Request, limit: number): Promise<string> {
  const reader = request.body?.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let size = 0
  for (;;) {
    const part = await reader?.read()
    if (!part || part.done) return text + decoder.decode()
    size += part.value.length
    if (size > limit) { await reader?.cancel(); throw new Error('Too long') }
    text += decoder.decode(part.value, { stream: true })
  }
}

/** Sends what is due. An email that fails is tried again by a later run, with the same jobs and the same key. */
export async function sendDue({ subscribers, mailer, secret, letterhead, now, log, fetch = globalThis.fetch }: NewsletterService): Promise<{ sent: number; nothing: number; failed: number }> {
  const count = { sent: 0, nothing: 0, failed: 0 }
  const due = await subscribers.due(EACH_RUN)
  if (!due.length) return count
  const jobsFor = await jobReader(letterhead.site, fetch)
  for (const person of due) {
    try {
      const jobs = await jobsFor(person.home)
      const found = person.planned ? samePick(person, jobs, person.planned) : pickJobs(person, jobs, person.sent, now())
      if (!found.length) { await subscribers.done(person.id); count.nothing++; continue }
      if (!person.planned && !(await subscribers.plan(person.id, found.map((f) => f.job.id)))) { log('digest: no emails left today'); break }
      const mail = digestMail(letterhead, person, found, await personToken(secret, person.id, now()), now())
      await mailer.send({ ...mail, key: `digest/${person.id}/${person.due}` })
      await subscribers.done(person.id)
      count.sent++
    } catch (error) {
      log(`digest: ${error instanceof Error ? error.name : 'error'}`)
      count.failed++
    }
  }
  return count
}

/** Answers one request. `address` is where it came from. */
export async function serveNewsletter(request: Request, address: string, service: NewsletterService): Promise<Response> {
  const { subscribers, mailer, secret, timerKey, webhookSecret, letterhead, now, log, bits } = service
  const origin = new URL(letterhead.site).origin
  const headers = {
    'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST',
    'access-control-max-age': '86400', vary: 'origin', 'cache-control': 'no-store', 'content-type': 'application/json', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
  }
  const reply = (status: number, body: object) => new Response(JSON.stringify(body), { status, headers })
  const time = now()
  const person = async (sealed: string, kind: 'confirm' | 'person') => (await unseal(secret, personShape(kind), sealed, time))?.id ?? null
  const query = new URL(request.url).searchParams
  let what = 'request'
  try {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })

    // The button some mail apps show next to the sender. They send a POST without any page (RFC 8058).
    // A person who opens the same address sees the page where they can leave.
    const leaving = query.get('leave')
    if (leaving !== null) {
      what = 'leave'
      if (request.method !== 'POST') return new Response(null, { status: 303, headers: { location: `${letterhead.site}email/#leave=${encodeURIComponent(leaving.slice(0, 1000))}`, 'referrer-policy': 'no-referrer' } })
      const id = await person(leaving, 'person')
      if (!id) return reply(400, { refused: 'link' })
      await subscribers.leave(id)
      return reply(200, { ok: true })
    }
    if (request.method !== 'POST') return reply(405, { refused: 'method' })
    if (query.has('send')) {
      what = 'send'
      // Compared as hashes, so that the time it takes says nothing about the key.
      const given = await keyedHash(secret, request.headers.get('x-timer-key') ?? '')
      if (given !== (await keyedHash(secret, timerKey))) return reply(403, { refused: 'key' })
      return reply(200, await sendDue(service))
    }
    if (query.has('report')) {
      what = 'report'
      const event = webhookSecret && await readWebhook(request, await readText(request, MAX_REPORT), webhookSecret, time)
      if (!event) return reply(403, { refused: 'signature' })
      const why = event.type === 'email.complained' ? 'complained' : event.type === 'email.bounced' && event.permanent ? 'bounced' : null
      if (why) for (const email of event.to) await subscribers.block(email, await addressId(secret, email), why)
      return reply(200, { ok: true })
    }

    if (request.headers.get('origin') !== origin) return reply(403, { refused: 'origin' })
    let step: z.infer<typeof steps>
    try { step = steps.parse(JSON.parse(await readText(request, MAX_BODY))) } catch { return reply(400, { refused: 'request' }) }
    what = step.step
    if (step.step === 'hello') return reply(200, { puzzle: await seal(secret, { kind: 'email-puzzle', id: crypto.randomUUID(), until: time + PUZZLE }), bits })
    if (step.step === 'ask') {
      if (!(await unseal(secret, puzzleShape, step.puzzle, time)) || !(await proves(step.puzzle, step.answer, bits))) return reply(403, { refused: 'puzzle' })
      const { email, language } = step
      const asked = await subscribers.ask({ ...step.choices, email, language, visitor: await visitorId(secret, address, time), address: await addressId(secret, email), wording: `${WORDING}/${language}/${step.choices.every}` })
      if (asked && 'refused' in asked) return reply(429, asked satisfies { refused: Refusal })
      // The answer is the same whether or not an address is known, so nobody can find out who gets emails.
      if (asked) {
        const sealed = asked.confirmed ? await personToken(secret, asked.id, time) : await confirmToken(secret, asked.id, time)
        await mailer.send({ ...confirmMail(letterhead, email, language, sealed, asked.confirmed), key: `ask/${asked.id}/${time}` })
      }
      return reply(200, { ok: true })
    }
    const id = await person(step.token, step.step === 'confirm' ? 'confirm' : 'person')
    if (!id) return reply(400, { refused: 'link' })
    if (step.step === 'leave') { await subscribers.leave(id); return reply(200, { ok: true }) }
    if (step.step === 'change' && !(await subscribers.change(id, step.choices))) return reply(404, { refused: 'gone' })
    if (step.step === 'confirm' && !(await subscribers.confirm(id))) return reply(404, { refused: 'gone' })
    const known = await subscribers.get(id)
    if (!known) return reply(404, { refused: 'gone' })
    const { id: _id, language: _language, ...rest } = known
    return reply(200, { ...rest, ...(step.step === 'confirm' && { token: await personToken(secret, id, time) }) })
  } catch (error) {
    // Only the kind of error is written down. Its message could hold an address.
    log(`${what}: ${error instanceof Error ? error.name : 'error'}`)
    return reply(502, { refused: 'service' })
  }
}
