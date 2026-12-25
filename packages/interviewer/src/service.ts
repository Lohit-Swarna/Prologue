import { followUps, languages, MAX_ANSWER, personStages, proves, SPEECH_RATE, targetRoles, type InterviewLength, type Question } from '@prologue/core'
import { questionById } from '@prologue/role-packs'
import { skillName, skills } from '@prologue/skills/names'
import { z } from 'zod'
import type { LanguageModel } from './model.ts'
import { judge, judgeAsk, phrase, phraseAsk } from './prompts.ts'
import type { SpeechWriter } from './writer.ts'

export type Refusal = 'busy' | 'visitor' | 'used' | 'turns' | 'ended'
/** Counts interviews, requests and money. Nothing a person says is ever given to it. */
export interface Ledger {
  /** Whether a new interview could start now. */
  room(visitor: string): Promise<Refusal | null>
  begin(session: string, visitor: string, seconds: number): Promise<Refusal | null>
  /** Sets money aside for one request, or refuses it. */
  reserve(session: string, step: 'phrase' | 'judge' | 'write', most: number, micros: number): Promise<Refusal | null>
  /** Replaces the money set aside by what the request really cost. */
  spent(reserved: number, micros: number): Promise<void>
}
export interface Service {
  model: LanguageModel
  /** Turns speech into text, or null when this site does that only on the visitor's device. */
  writer: SpeechWriter | null
  ledger: Ledger
  secret: string
  /** The only website that may call this, such as https://name.github.io. */
  origin: string
  now: () => number
  log: (event: string) => void
  /** How hard the puzzle is. */
  bits: number
}

/** Long enough for the longest interview with extra time, a break and the report. */
const SESSION_SECONDS = 2 * 60 * 60
const PUZZLE_SECONDS = 10 * 60
/** About a quarter of a second on a laptop, and one or two on a cheap phone. */
export const PUZZLE_BITS = 13
/** Three of the longest answers in Devanagari, which takes three bytes a letter. */
const MAX_BODY = 90_000
/** Half a minute of sound, two bytes for each sample, and the line before it. */
const MAX_SOUND = 30 * SPEECH_RATE * 2
const MAX_HEAD = 2500
/** An interview with extra time has at most 45 minutes of answers, in parts of about ten seconds. */
const MOST_RECORDINGS = 300
const MOST_QUESTIONS: Record<InterviewLength, number> = { full: 8, short: 3 }

const text = z.string().trim().min(1).max(MAX_ANSWER)
const steps = z.discriminatedUnion('step', [
  z.strictObject({ step: z.literal('hello') }),
  z.strictObject({
    step: z.literal('start'), puzzle: z.string().max(600), answer: z.string().regex(/^\d{1,12}$/),
    stage: z.enum(personStages), role: z.enum(targetRoles), length: z.enum(['full', 'short']), questions: z.array(z.string().max(80)).min(1).max(8),
  }),
  z.strictObject({ step: z.literal('phrase'), session: z.string().max(2000), question: z.string().max(80), follow: z.enum(followUps), answers: z.array(text).min(1).max(3) }),
  z.strictObject({
    step: z.literal('judge'), session: z.string().max(2000), question: z.string().max(80),
    language: z.enum(languages).default('en'), answers: z.array(z.strictObject({ follow: z.enum(followUps).nullable(), text })).min(1).max(3),
  }),
])
const recordingShape = z.strictObject({ step: z.literal('write'), session: z.string().max(2000), language: z.enum(languages) })
const puzzleShape = z.object({ kind: z.literal('puzzle'), id: z.string(), until: z.number() })
const sessionShape = z.object({
  kind: z.literal('session'), id: z.string(), until: z.number(), stage: z.enum(personStages), role: z.enum(targetRoles), questions: z.array(z.string()),
})

const base64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
const fromBase64 = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
const encode = (s: string) => new TextEncoder().encode(s)
const keyFor = (secret: string) => crypto.subtle.importKey('raw', encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])

async function seal(secret: string, content: object): Promise<string> {
  const body = base64(encode(JSON.stringify(content)))
  return `${body}.${base64(new Uint8Array(await crypto.subtle.sign('HMAC', await keyFor(secret), encode(body))))}`
}
/** Reads something this service signed, unless it was changed or is too old. */
async function unseal<T extends { until: number }>(secret: string, shape: z.ZodType<T>, sealed: string, now: number): Promise<T | null> {
  try {
    const [body = '', signature = ''] = sealed.split('.')
    if (!(await crypto.subtle.verify('HMAC', await keyFor(secret), fromBase64(signature), encode(body)))) return null
    const read = shape.safeParse(JSON.parse(new TextDecoder().decode(fromBase64(body))))
    return read.success && read.data.until > now ? read.data : null
  } catch {
    return null
  }
}
/** Tells visitors apart for one day without keeping their address. The next day the same address gives another value. */
export async function visitorId(secret: string, address: string, now: number): Promise<string> {
  const day = new Date(now).toISOString().slice(0, 10)
  return base64(new Uint8Array(await crypto.subtle.sign('HMAC', await keyFor(secret), encode(`visitor ${day} ${address}`)))).slice(0, 22)
}
const nameOf = (id: string) => (skills.some((s) => s.id === id) ? skillName(id) : null)

/** Reads a body, but never more than the limit, whatever its headers say. */
async function read(request: Request, limit: number): Promise<Uint8Array<ArrayBuffer>> {
  const reader = request.body?.getReader()
  const parts: Uint8Array[] = []
  let size = 0
  for (;;) {
    const part = await reader?.read()
    if (!part || part.done) break
    size += part.value.length
    if (size > limit) { await reader?.cancel(); throw new Error('Too long') }
    parts.push(part.value)
  }
  const all = new Uint8Array(size)
  let at = 0
  for (const part of parts) { all.set(part, at); at += part.length }
  return all
}
const parse = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder().decode(bytes))
/** A recording is one line of JSON and then the sound itself, which is a quarter smaller than sound inside JSON. */
async function readRecording(request: Request) {
  const body = await read(request, MAX_HEAD + MAX_SOUND)
  const end = body.indexOf(10)
  const sound = body.slice(end + 1)
  if (end < 0 || end > MAX_HEAD || sound.length % 2 || sound.length < SPEECH_RATE / 5 || sound.length > MAX_SOUND) throw new Error('Not a recording')
  return { ...recordingShape.parse(parse(body.subarray(0, end))), sound }
}

/** Answers one request from the site. `address` is where it came from. */
export async function serve(request: Request, address: string, { model, writer, ledger, secret, origin, now, log, bits }: Service): Promise<Response> {
  const headers = {
    'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST',
    'access-control-max-age': '86400', vary: 'origin', 'cache-control': 'no-store', 'content-type': 'application/json', 'x-content-type-options': 'nosniff',
  }
  const reply = (status: number, body: object) => new Response(JSON.stringify(body), { status, headers })
  const refuse = (why: Refusal) => reply(why === 'used' || why === 'ended' ? 409 : 429, { refused: why })
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  if (request.method !== 'POST') return reply(405, { refused: 'method' })
  if (request.headers.get('origin') !== origin) return reply(403, { refused: 'origin' })
  let step: z.infer<typeof steps> | Awaited<ReturnType<typeof readRecording>>
  try {
    step = request.headers.get('content-type') === 'application/octet-stream' ? await readRecording(request) : steps.parse(parse(await read(request, MAX_BODY)))
  } catch {
    return reply(400, { refused: 'request' })
  }

  let reserved = 0
  try {
    const time = now()
    if (step.step === 'hello') {
      const why = await ledger.room(await visitorId(secret, address, time))
      return why ? refuse(why) : reply(200, { puzzle: await seal(secret, { kind: 'puzzle', id: crypto.randomUUID(), until: time + PUZZLE_SECONDS * 1000 }), bits })
    }
    if (step.step === 'start') {
      const { stage, role } = step
      const puzzle = await unseal(secret, puzzleShape, step.puzzle, time)
      if (!puzzle || !(await proves(step.puzzle, step.answer, bits))) return reply(403, { refused: 'puzzle' })
      const known = step.questions.every((id) => questionById(id, role, stage, nameOf))
      if (!known || new Set(step.questions).size !== step.questions.length || step.questions.length > MOST_QUESTIONS[step.length]) return reply(400, { refused: 'questions' })
      // The puzzle's id becomes the interview's id, so one puzzle starts one interview.
      const why = await ledger.begin(puzzle.id, await visitorId(secret, address, time), SESSION_SECONDS)
      if (why) return refuse(why)
      return reply(200, { session: await seal(secret, { kind: 'session', id: puzzle.id, until: time + SESSION_SECONDS * 1000, stage, role, questions: step.questions }) })
    }
    const session = await unseal(secret, sessionShape, step.session, time)
    if (!session) return refuse('ended')
    if (step.step === 'write') {
      if (!writer) return reply(400, { refused: 'request' })
      const cost = writer.most(step.sound.length / 2 / SPEECH_RATE)
      const why = await ledger.reserve(session.id, 'write', MOST_RECORDINGS, cost)
      if (why) return refuse(why)
      reserved = cost
      return reply(200, { text: (await writer.write(step.sound, step.language)).slice(0, MAX_ANSWER) })
    }
    const question: Question | null = session.questions.includes(step.question) ? questionById(step.question, session.role, session.stage, nameOf) : null
    if (!question) return reply(400, { refused: 'questions' })
    const about = { question, role: session.role, stage: session.stage }
    const asks = session.questions.length

    if (step.step === 'phrase') {
      const set = model.most(phraseAsk(about, step.follow, step.answers))
      const why = await ledger.reserve(session.id, 'phrase', asks * 2, set)
      if (why) return refuse(why)
      reserved = set
      const { text: words, micros } = await phrase(model, about, step.follow, step.answers)
      reserved = 0
      await ledger.spent(set, micros)
      return reply(200, { text: words })
    }
    const set = 2 * model.most(judgeAsk(about, step.answers))
    // Each question may be judged twice, in case the first reply is lost on the way.
    const why = await ledger.reserve(session.id, 'judge', asks * 2, set)
    if (why) return refuse(why)
    reserved = set
    const { judgement, micros, refused } = await judge(model, about, step.answers)
    reserved = 0
    await ledger.spent(set, micros)
    if (refused.length) log(`judge: ${refused.length} refused`)
    return reply(200, { judgement })
  } catch (error) {
    // Only the kind of error is written down. Its message could hold someone's words.
    log(`${step.step}: ${error instanceof Error ? error.name : 'error'}`)
    // What a failed request cost is not known, so the money set aside for it stays counted.
    return reply(502, { refused: reserved ? 'model' : 'service' })
  }
}
