import { answersTo, toPcm, type Language, restoreJudgement, solve, type FollowUp, type Interview, type InterviewEngine, type InterviewLength, type PersonStage, type TargetRole } from '@prologue/core'

/** Whether this site was set up with an AI interviewer. Without one, nothing about it is shown. */
export const hasAi = __INTERVIEW_URL__ !== ''
/** Whether its service can also turn speech into text, with ElevenLabs. */
export const hasOnlineVoice = hasAi && __ONLINE_VOICE__

const reasons = ['busy', 'visitor', 'ended', 'turns'] as const
/** Why the AI could not help. "failed" covers everything that may work if tried again. */
export type Refused = (typeof reasons)[number] | 'failed'
export class AiRefused extends Error {
  readonly why: Refused
  constructor(why: Refused) { super(why); this.why = why }
}

async function send(step: object | Blob, wait: number, signal?: AbortSignal): Promise<Record<string, unknown>> {
  let body: unknown
  try {
    const limit = AbortSignal.timeout(wait)
    const response = await fetch(__INTERVIEW_URL__, {
      method: 'POST', headers: { 'content-type': step instanceof Blob ? 'application/octet-stream' : 'application/json' }, body: step instanceof Blob ? step : JSON.stringify(step), credentials: 'omit', referrerPolicy: 'no-referrer',
      signal: signal ? AbortSignal.any([limit, signal]) : limit,
    })
    body = await response.json()
  } catch { throw new AiRefused('failed') }
  const reply = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {}
  if ('refused' in reply) throw new AiRefused(reasons.find((r) => r === reply.refused) ?? 'failed')
  return reply
}

/** Starts an interview with the AI, or says why it cannot. Sends the role, the stage and which questions, and nothing else. */
export async function openSession(about: { stage: PersonStage; role: TargetRole; length: InterviewLength; questions: string[] }, signal: AbortSignal): Promise<string> {
  const { puzzle, bits } = await send({ step: 'hello' }, 15_000, signal)
  // A puzzle that would take minutes is not from our own service.
  if (typeof puzzle !== 'string' || typeof bits !== 'number' || !(bits <= 20)) throw new AiRefused('failed')
  const answer = await solve(puzzle, bits, () => signal.aborted).catch(() => { throw new AiRefused('failed') })
  const { session } = await send({ step: 'start', puzzle, answer, ...about }, 15_000, signal)
  if (typeof session !== 'string') throw new AiRefused('failed')
  return session
}

export const engineFor = (session: string, signal?: AbortSignal): InterviewEngine => ({
  async phrase({ question, follow, answers }) {
    const { text } = await send({ step: 'phrase', session, question, follow, answers }, 8000, signal)
    return typeof text === 'string' && text.length <= 300 ? text : null
  },
  judge: async ({ question, language, answers }) => restoreJudgement((await send({ step: 'judge', session, question, language, answers }, 140_000, signal)).judgement),
})

/** The words for the follow-up being asked. Null, for any reason, means the prepared one is asked. */
export const wordsFor = (interview: Interview, follow: FollowUp, signal: AbortSignal): Promise<string | null> => {
  const question = interview.questions[interview.at]?.id
  if (!interview.session || !question) return Promise.resolve(null)
  return engineFor(interview.session, signal).phrase({ question, follow, answers: answersTo(interview, question).map((a) => a.text) }).catch(() => null)
}

/** Has up to 30 seconds of sound written down by ElevenLabs, through our service. */
export async function writeOnline(session: string, audio: Float32Array, language: Language): Promise<string> {
  const { text } = await send(new Blob([JSON.stringify({ step: 'write', session, language }), '\n', toPcm(audio)]), 30_000)
  if (typeof text !== 'string') throw new AiRefused('failed')
  return text
}
