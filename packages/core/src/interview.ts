import { personStages, targetRoles, type PersonStage, type TargetRole } from './matching.ts'
import { languageIn, type Language } from './languages.ts'
import { countWords, isTheirWords, notEnough, scores, type Answer, type Judgement } from './report.ts'

/** How a question is pitched. A student is never asked about leading a team, nor a lead about syntax. */
export const levels = ['starting', 'working', 'senior', 'lead'] as const
export type Level = (typeof levels)[number]
const levelFor: Record<PersonStage, Level> = {
  student: 'starting', intern: 'starting', fresher: 'starting', switching: 'starting',
  early: 'working', mid: 'working', returning: 'working', senior: 'senior', lead: 'lead',
}
export const levelOf = (stage: PersonStage): Level => levelFor[stage]

/** What a follow-up asks for: a real example, their own part, the reasoning, or the result. */
export const followUps = ['example', 'part', 'reason', 'result'] as const
export type FollowUp = (typeof followUps)[number]

export interface Question {
  id: string
  kind: 'warmup' | 'core' | 'skill'
  skill: string | null
  text: string
  /** What a strong answer covers, in the first person, for self-review. */
  points: string[]
  /** The follow-ups that make sense for this question. */
  follow: FollowUp[]
}
export interface Turn {
  question: string
  follow: FollowUp | null
  /** The follow-up in the AI's words. Null when the prepared one was asked. */
  asked: string | null
  text: string
}
export type InterviewLength = 'full' | 'short'
export type EndReason = 'covered' | 'time' | 'stopped'

export interface Interview {
  id: string
  startedAt: string
  length: InterviewLength
  extraTime: boolean
  stage: PersonStage
  role: TargetRole
  questions: Question[]
  /** The language they answer in. The questions are in English. */
  answersIn: Language
  phase: 'answering' | 'paused' | 'review'
  ended: EndReason | null
  /** The question being asked, and the follow-up to it, if any. */
  at: number
  follow: FollowUp | null
  turns: Turn[]
  /** The answer being written. Saved on every change, so a refresh loses nothing. */
  draft: string
  /** Time spent, without pauses, and when it was last counted. Null while the clock is stopped. */
  activeMs: number
  countedAt: number | null
  /** The signed session for the AI, or null in the guided version. */
  session: string | null
  /** The signed session for writing speech down online, or null when that happens on the device. */
  voice: string | null
  /** The AI's words for the follow-up being asked. "waiting" until they come, or until it takes too long. */
  wording: { is: 'waiting' } | { is: 'ready'; text: string } | null
  /** What the AI said about each question, checked by code, and the ones the person says are wrong. */
  judged: Record<string, Judgement>
  disputed: string[]
  /** The points the person ticked for each question, and their note on what to practise. */
  covered: Record<string, number[]>
  note: string
}

const MINUTE = 60_000
/** A longer gap means the device slept or the page was hidden, so it is not counted. */
const LONGEST_GAP = 45_000
export const MAX_ANSWER = 8000
const MAX_NOTE = 2000
const followUpLimit: Record<InterviewLength, number> = { full: 2, short: 1 }

/** When no new question starts, and when the interview stops whatever is happening. */
export function timeLimits({ length, extraTime }: Pick<Interview, 'length' | 'extraTime'>): { target: number; stop: number } {
  const more = extraTime ? 1.5 : 1
  return length === 'full' ? { target: 20 * MINUTE * more, stop: 30 * MINUTE * more } : { target: 7 * MINUTE * more, stop: 10 * MINUTE * more }
}

export interface InterviewStart { id: string; now: number; length: InterviewLength; extraTime: boolean; stage: PersonStage; role: TargetRole; questions: Question[]; answersIn?: Language; session?: string | null; voice?: string | null }
export function startInterview({ now, session = null, voice = null, answersIn = 'en', ...rest }: InterviewStart): Interview {
  return {
    ...rest, startedAt: new Date(now).toISOString(), phase: 'answering', ended: null, at: 0, follow: null, turns: [], draft: '',
    activeMs: 0, countedAt: now, covered: {}, note: '', answersIn, session, voice, wording: null, judged: {}, disputed: [],
  }
}

export type InterviewEvent =
  /** From now on, speech is written down on the device. */
  | { type: 'voiceHere' }
  | { type: 'draft'; text: string }
  | { type: 'answer'; now: number }
  | { type: 'skip'; now: number }
  | { type: 'tick'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  | { type: 'stop'; now: number }
  | { type: 'worded'; text: string | null; turn: number }
  | { type: 'judged'; question: string; judgement: Judgement }
  | { type: 'dispute'; question: string }
  | { type: 'cover'; question: string; point: number }
  | { type: 'note'; text: string }

const first = /\b(i|i'm|i've|i'd|my|me|mine|myself)\b/
const reason = /\b(because|since|so that|so i|so we|in order to|reason|instead of|rather than|trade-?offs?|chose|decided|to avoid|therefore|the problem was|otherwise)\b/
const result = /\b(result(?:ed)?|in the end|finally|ended up|now|after that|reduced|increased|improved|faster|slower|saved|dropped|grew|fixed|solved|worked|launched|released|shipped|learn(?:ed|t)|users?|passed|won|marks|per ?cent)\b|\d+ ?(%|x\b|ms\b|percent)/
const example = /\b(for example|for instance|such as|once|when (?:i|we)|last (?:year|month|week|semester)|project|internship|at work|we had|i built|i made|i wrote|i worked|i used|we built|we used)\b/

/**
 * What an answer has not shown yet, or null. It looks for ordinary signal words and judges nothing:
 * its only use is to choose a follow-up question.
 */
export function missingFrom(text: string, allowed: readonly FollowUp[], asked: readonly FollowUp[], answersIn: Language = 'en'): FollowUp | null {
  const plain = text.toLowerCase().replaceAll('’', "'")
  const words = countWords(plain)
  // The signal words are English, so an answer in another language is only checked for length.
  const english = answersIn === 'en' && !/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(plain)
  const shown: Record<FollowUp, boolean> = {
    example: words >= 25 && (!english || example.test(plain)), part: !english || first.test(plain),
    reason: !english || reason.test(plain), result: !english || result.test(plain),
  }
  return allowed.find((f) => !shown[f] && !asked.includes(f)) ?? null
}

/** Counts the time since the last count. After a long gap the interview pauses instead. */
function count(state: Interview, now: number): Interview {
  if (state.countedAt === null) return state
  const gap = now - state.countedAt
  if (gap > LONGEST_GAP) return { ...state, phase: 'paused', countedAt: null }
  return { ...state, activeMs: state.activeMs + Math.max(0, gap), countedAt: now }
}
function keepDraft(state: Interview): Interview {
  const text = state.draft.trim()
  const question = state.questions[state.at]
  if (!text || !question) return { ...state, draft: '' }
  return { ...state, draft: '', turns: [...state.turns, { question: question.id, follow: state.follow, asked: state.wording?.is === 'ready' ? state.wording.text : null, text }] }
}
const finish = (state: Interview, ended: EndReason): Interview =>
  ({ ...keepDraft(state), phase: 'review', ended, follow: null, wording: null, countedAt: null })

function nextQuestion(state: Interview): Interview {
  if (state.at + 1 >= state.questions.length) return finish(state, 'covered')
  if (state.activeMs >= timeLimits(state).target) return finish(state, 'time')
  return { ...state, at: state.at + 1, follow: null, wording: null, draft: '' }
}
function decide(state: Interview): Interview {
  const { target, stop } = timeLimits(state)
  const question = state.questions[state.at]
  if (state.activeMs >= stop || !question) return finish(state, 'time')
  const here = state.turns.filter((t) => t.question === question.id)
  const asked = here.flatMap((t) => (t.follow ? [t.follow] : []))
  if (asked.length < followUpLimit[state.length] && state.activeMs < target) {
    const follow = missingFrom(here.map((t) => t.text).join('\n'), question.follow, asked, state.answersIn)
    if (follow) return { ...state, follow, wording: state.session ? { is: 'waiting' } : null }
  }
  return nextQuestion(state)
}

/** Every step of an interview. An event that makes no sense in a phase changes nothing. */
export function interview(state: Interview, event: InterviewEvent): Interview {
  if (event.type === 'cover') {
    if (state.phase !== 'review') return state
    const ticked = state.covered[event.question] ?? []
    const points = ticked.includes(event.point) ? ticked.filter((p) => p !== event.point) : [...ticked, event.point].sort((a, b) => a - b)
    return { ...state, covered: { ...state.covered, [event.question]: points } }
  }
  if (event.type === 'judged') {
    // Checked again here, so that a level can never be shown without the person's own words.
    const answers = answersTo(state, event.question).map((a) => a.text)
    if (state.phase !== 'review' || !answers.length) return state
    const { judgement } = event
    return { ...state, judged: { ...state.judged, [event.question]: judgement.score && isTheirWords(judgement.quote, answers) ? judgement : notEnough } }
  }
  if (event.type === 'dispute') {
    if (!state.judged[event.question]) return state
    return { ...state, disputed: state.disputed.includes(event.question) ? state.disputed.filter((q) => q !== event.question) : [...state.disputed, event.question] }
  }
  if (event.type === 'voiceHere') return { ...state, voice: null }
  if (event.type === 'note') return state.phase === 'review' ? { ...state, note: event.text.slice(0, MAX_NOTE) } : state
  if (state.phase === 'review') return state
  // Words for an earlier follow-up can come late, and are not shown then.
  if (event.type === 'worded') return state.wording?.is === 'waiting' && event.turn === state.turns.length ? { ...state, wording: event.text ? { is: 'ready', text: event.text } : null } : state
  if (event.type === 'stop') return finish(count(state, event.now), 'stopped')
  // Spoken words can arrive just after a pause.
  if (event.type === 'draft') return { ...state, draft: event.text.slice(0, MAX_ANSWER) }
  if (state.phase === 'paused') return event.type === 'resume' ? { ...state, phase: 'answering', countedAt: event.now } : state
  switch (event.type) {
    case 'pause': return { ...count(state, event.now), phase: 'paused', countedAt: null }
    case 'resume': return state
    case 'tick': {
      const next = count(state, event.now)
      return next.activeMs >= timeLimits(next).stop ? finish(next, 'time') : next
    }
    // Someone who answers after a long gap is clearly there, so the answer counts and the gap does not.
    case 'answer': return state.draft.trim() ? decide(keepDraft({ ...count(state, event.now), phase: 'answering', countedAt: event.now })) : state
    case 'skip': return nextQuestion({ ...count(state, event.now), phase: 'answering', countedAt: event.now })
  }
}

/** Everything said about one question, in order. */
export const answersTo = ({ turns }: Pick<Interview, 'turns'>, question: string): Answer[] =>
  turns.filter((t) => t.question === question).map(({ follow, text }) => ({ follow, text }))

export interface PracticePrefs { ai: boolean; own: boolean; online: boolean; length: InterviewLength; extraTime: boolean; aloud: boolean }
/** Kept apart from finished interviews, because this is saved on every letter typed. */
export interface Practice { current: Interview | null; prefs: PracticePrefs }
export const newPractice: Practice = { current: null, prefs: { ai: false, own: false, online: false, length: 'short', extraTime: false, aloud: false } }
const MAX_PAST = 20
/** Adds a finished interview to the earlier ones, newest first. One without answers is not kept. */
export const addPast = (past: Interview[], done: Interview): Interview[] =>
  done.turns.length ? [done, ...past.filter((p) => p.id !== done.id)].slice(0, MAX_PAST) : past

/** How many of a finished interview's points the person said they covered. Not a score. */
export function pointsCovered(interview: Interview): { covered: number; of: number } {
  const answered = interview.questions.filter((q) => q.kind !== 'warmup' && interview.turns.some((t) => t.question === q.id))
  return { covered: answered.reduce((n, q) => n + (interview.covered[q.id]?.length ?? 0), 0), of: answered.reduce((n, q) => n + q.points.length, 0) }
}

const record = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {})
const list = (v: unknown, most: number): unknown[] => (Array.isArray(v) ? v.slice(0, most) : [])
const line = (v: unknown, most: number): string => (typeof v === 'string' ? v.slice(0, most) : '')
const pick = <T extends string>(all: readonly T[], v: unknown): T | null => all.find((x) => x === v) ?? null

/** Reads a judgement that came over the network or from a file. */
export function restoreJudgement(saved: unknown): Judgement {
  const j = record(saved)
  const score = scores.find((s) => s === j.score)
  const text = (v: unknown) => line(v, 1500)
  return score ? { score, quote: line(j.quote, MAX_ANSWER), worked: text(j.worked), missing: text(j.missing), stronger: text(j.stronger), practise: text(j.practise) } : notEnough
}

function restoreInterview(saved: unknown): Interview | null {
  const s = record(saved)
  const stage = pick(personStages, s.stage)
  const role = pick(targetRoles, s.role)
  const questions = list(s.questions, 20).flatMap((v): Question[] => {
    const q = record(v)
    const id = line(q.id, 80)
    const text = line(q.text, 600)
    return id && text ? [{
      id, text, kind: pick(['warmup', 'core', 'skill'], q.kind) ?? 'core', skill: line(q.skill, 40) || null,
      points: list(q.points, 10).map((p) => line(p, 300)).filter(Boolean), follow: followUps.filter((f) => list(q.follow, 4).includes(f)),
    }] : []
  })
  const at = Math.trunc(Number(s.at))
  const startedAt = line(s.startedAt, 40)
  if (!stage || !role || !line(s.id, 80) || !(at >= 0 && at < questions.length) || Number.isNaN(Date.parse(startedAt))) return null
  const done = s.phase === 'review'
  const covered = record(s.covered)
  const time = Number(s.activeMs)
  const judged = record(s.judged)
  const wording = record(s.wording)
  const words = line(wording.text, 300)
  const turns = list(s.turns, 100).flatMap((v): Turn[] => {
    const t = record(v)
    const question = questions.find((q) => q.id === t.question)
    return question && line(t.text, 1) ? [{ question: question.id, follow: pick(followUps, t.follow), asked: line(t.asked, 300) || null, text: line(t.text, MAX_ANSWER) }] : []
  })
  const found = questions.filter((q) => q.id in judged).map((q): [string, Judgement] => [q.id, restoreJudgement(judged[q.id])])
    .map(([id, j]): [string, Judgement] => [id, isTheirWords(j.quote, answersTo({ turns }, id).map((a) => a.text)) ? j : notEnough])
  return {
    id: line(s.id, 80), startedAt, length: s.length === 'short' ? 'short' : 'full', extraTime: s.extraTime === true, stage, role, questions,
    // Nobody is answering right after a refresh, so the clock waits for them.
    phase: done ? 'review' : 'paused', ended: done ? (pick(['covered', 'time', 'stopped'], s.ended) ?? 'covered') : null,
    at, follow: pick(followUps, s.follow), draft: line(s.draft, MAX_ANSWER), note: line(s.note, MAX_NOTE),
    turns, answersIn: languageIn(s.answersIn) ?? 'en', session: line(s.session, 2000) || null, voice: line(s.voice, 2000) || null, wording: words ? { is: 'ready', text: words } : null,
    judged: Object.fromEntries(found), disputed: found.map(([id]) => id).filter((id) => list(s.disputed, 20).includes(id)),
    activeMs: time >= 0 && time < 24 * 60 * MINUTE ? time : 0, countedAt: null,
    covered: Object.fromEntries(questions.flatMap((q) => {
      const points = q.points.map((_, i) => i).filter((i) => list(covered[q.id], 10).includes(i))
      return points.length ? [[q.id, points]] : []
    })),
  }
}
/** Reads saved interviews. They may come from a file someone was sent, so every part is checked. */
export function restorePractice(saved: unknown): Practice {
  const { current, prefs } = record(saved)
  const { ai, own, online, length, extraTime, aloud } = record(prefs)
  return { current: restoreInterview(current), prefs: { ai: ai === true, own: own === true, online: online === true, length: length === 'full' ? 'full' : 'short', extraTime: extraTime === true, aloud: aloud === true } }
}
export const restorePast = (saved: unknown): Interview[] =>
  list(saved, MAX_PAST).flatMap((p) => restoreInterview(p) ?? []).filter((p) => p.phase === 'review')
