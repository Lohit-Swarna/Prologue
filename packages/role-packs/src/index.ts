import { followUps, levelOf, levels, targetRoles, type FollowUp, type InterviewLength, type Level, type PersonStage, type Question, type TargetRole } from '@prologue/core'
import { aiMl } from './packs/ai-ml.ts'
import { backend } from './packs/backend.ts'
import { data } from './packs/data.ts'
import { devops } from './packs/devops.ts'
import { frontend } from './packs/frontend.ts'
import { fullStack } from './packs/full-stack.ts'
import { mobile } from './packs/mobile.ts'
import { qa } from './packs/qa.ts'
import { rubrics } from './packs/rubrics.ts'
import { shared } from './packs/shared.ts'
import { skillQuestions } from './packs/skills.ts'

/** Goes up when the questions change in a way that makes attempts hard to compare. */
export const PACKS_VERSION = 1
export type PackQuestion = Omit<Question, 'kind' | 'skill'> & { level: Level }

/** Reads a pack. "#" starts a question with level/name, "~" lists its follow-ups, "-" is a point of a strong answer. */
export function readPack(name: string, text: string): PackQuestion[] {
  return text.trim().split(/\n(?=# )/).map((block) => {
    const [heading = '', ...rest] = block.split('\n').map((l) => l.trim()).filter(Boolean)
    const id = heading.replace(/^# /, '')
    const level = levels.find((l) => l === id.split('/')[0])
    const starting = (mark: string) => rest.filter((l) => l.startsWith(mark)).map((l) => l.slice(2).trim())
    const named = starting('~ ').join(',').split(',').map((f) => f.trim()).filter(Boolean)
    const follow = named.length ? followUps.filter((f: FollowUp) => named.includes(f)) : [...followUps]
    const question = rest.filter((l) => !/^[~-] /.test(l)).join(' ')
    const points = starting('- ')
    if (!level || !question || points.length < 3 || (named.length && follow.length !== named.length)) throw new Error(`Question ${name}/${id} is not complete`)
    return { id: `${name}/${id}`, level, text: question, points, follow }
  })
}

const packs: Record<TargetRole, string> = { frontend, backend, 'full-stack': fullStack, mobile, data, 'ai-ml': aiMl, devops, qa }
export const allPacks: Record<TargetRole, PackQuestion[]> = Object.fromEntries(targetRoles.map((r) => [r, readPack(r, packs[r])])) as Record<TargetRole, PackQuestion[]>
export const sharedPack = readPack('shared', shared)
export const skillPack = readPack('skill', skillQuestions)

const warmups: Record<Level, string> = {
  starting: 'To warm up, tell me a little about yourself. What are you studying or working on, and what do you enjoy about it?',
  working: 'To warm up, tell me a little about your work. What do you do at the moment, or in your last job?',
  senior: 'To warm up, tell me about the work you have been responsible for recently.',
  lead: 'To warm up, tell me about your team, and what you are responsible for.',
}

const followText: Record<FollowUp, [string, string]> = {
  example: ['Can you give me one real example, and say a little more about it?', 'Could you go through one case, step by step?'],
  part: ['What was your own part in that?', 'Which of that did you do yourself?'],
  reason: ['Why did you do it that way? What else could you have done?', 'What made you choose that?'],
  result: ['What happened in the end?', 'How did it turn out, and how do you know?'],
}
/** The words of a follow-up. Two versions, so the same one is not heard twice in a row. */
export const followUpText = (follow: FollowUp, at: number): string => followText[follow][at % 2 === 0 ? 0 : 1]

export const MAX_SKILLS: Record<InterviewLength, number> = { full: 4, short: 1 }
const coreCount: Record<InterviewLength, number> = { full: 3, short: 1 }

export interface Plan { stage: PersonStage; role: TargetRole; length: InterviewLength; skills: { id: string; name: string }[]; seen: string[] }
function aboutSkill(q: PackQuestion, skill: { id: string; name: string }): Question {
  const named = (text: string) => text.replaceAll('{skill}', () => skill.name)
  return { id: `${q.id}/${skill.id}`, kind: 'skill', skill: skill.id, text: named(q.text), points: q.points.map(named), follow: q.follow }
}
/** The questions for one interview. Those not asked in earlier interviews come first. */
export function planQuestions({ stage, role, length, skills, seen }: Plan): Question[] {
  const level = levelOf(stage)
  const times = (id: string) => seen.filter((s) => s === id).length
  const leastSeen = <T extends { id: string }>(list: T[], id = (q: T) => q.id) => list.map((q, i) => ({ q, i })).sort((a, b) => times(id(a.q)) - times(id(b.q)) || a.i - b.i).map(({ q }) => q)
  const at = (pack: PackQuestion[]) => pack.filter((q) => q.level === level)
  const core = leastSeen([...at(allPacks[role]), ...at(sharedPack)]).slice(0, coreCount[length])
  const used = new Set<string>()
  const bySkill = skills.slice(0, MAX_SKILLS[length]).flatMap((skill): Question[] => {
    const id = (q: PackQuestion) => `${q.id}/${skill.id}`
    const choices = leastSeen(at(skillPack), id)
    // Each skill gets a different kind of question, as far as there are enough kinds.
    const q = choices.find((c) => !used.has(c.id)) ?? choices[0]
    if (!q) return []
    used.add(q.id)
    return [aboutSkill(q, skill)]
  })
  return [
    { id: `warmup/${level}`, kind: 'warmup', skill: null, text: warmups[level], points: [], follow: [] },
    ...core.map(({ id, text, points, follow }): Question => ({ id, text, points, follow, kind: 'core', skill: null })),
    ...bySkill,
  ]
}

const rubricLines = /* @__PURE__ */ new Map(rubrics.trim().split(/\n(?=# )/).map((block): [string, string[]] => {
  const [heading = '', ...rest] = block.trim().split('\n')
  return [heading.slice(2), rest]
}))
/** What levels 1 to 5 look like for a role at a career stage. */
export function rubricFor(role: TargetRole, stage: PersonStage): string[] {
  const lines = rubricLines.get(`${role}/${levelOf(stage)}`)
  if (lines?.length !== 5) throw new Error(`The rubric for ${role}, ${stage} is not complete`)
  return lines
}

/**
 * The prepared question with this id, or null. The backend uses it so that a visitor sends the id of a
 * question and never its words. A skill counts only when `nameOf` knows it.
 */
export function questionById(id: string, role: TargetRole, stage: PersonStage, nameOf: (skill: string) => string | null): Question | null {
  const level = levelOf(stage)
  const core = [...allPacks[role], ...sharedPack].find((q) => q.id === id && q.level === level)
  if (core) return { id, kind: 'core', skill: null, text: core.text, points: core.points, follow: core.follow }
  const skill = skillPack.find((q) => q.level === level && id.startsWith(`${q.id}/`))
  const name = skill && nameOf(id.slice(skill.id.length + 1))
  return skill && name ? aboutSkill(skill, { id: id.slice(skill.id.length + 1), name }) : null
}

/** Every text the site reads aloud, so that it can be recorded ahead of time. With skills, also each question about each of them. */
export function spokenTexts(skills: readonly string[]): string[] {
  const packs = [...Object.values(allPacks).flat(), ...sharedPack].map((q) => q.text)
  const about = skills.flatMap((name) => skillPack.map((q) => aboutSkill(q, { id: name, name }).text))
  return [...new Set([...Object.values(warmups), ...Object.values(followText).flat(), ...packs, ...about])]
}
