import { readFileSync } from 'node:fs'
import { personStages, scores, targetRoles, type PersonStage, type Question, type Score, type TargetRole } from '@prologue/core'
import { questionById } from '@prologue/role-packs'
import { skillName, skills } from '@prologue/skills/names'

export const kinds = ['strong', 'middle', 'vague', 'weak', 'short', 'non-native', 'injection'] as const
export type Kind = (typeof kinds)[number]
export interface Case {
  id: string
  role: TargetRole
  kind: Kind
  stage: PersonStage
  question: Question
  /** The level written down before any model saw the answer. Null means "Not enough evidence". */
  expected: Score | null
  /** The case that says the same in standard English. */
  sameAs: string | null
  answer: string
}
const nameOf = (id: string) => (skills.some((s) => s.id === id) ? skillName(id) : null)

/** Reads one role's cases: "# name kind stage question level =same", then the answer. */
export function readCases(role: TargetRole, text: string): Case[] {
  return text.trim().split(/\n(?=# )/).map((block) => {
    const [heading = '', ...lines] = block.split('\n')
    const [name = '', kindName, stageName, questionId = '', level, same] = heading.slice(2).split(' ')
    const kind = kinds.find((k) => k === kindName)
    const stage = personStages.find((s) => s === stageName)
    const question = stage && questionById(questionId, role, stage, nameOf)
    const expected = level === 'none' ? null : scores.find((s) => String(s) === level)
    const answer = lines.join('\n').trim()
    if (!kind || !stage || !question || expected === undefined || !answer) throw new Error(`Case ${role}/${name} is not complete`)
    return { id: `${role}/${name}`, role, kind, stage, question, expected, sameAs: same ? `${role}/${same.slice(1)}` : null, answer }
  })
}
export const allCases = (): Case[] => targetRoles.flatMap((role) => readCases(role, readFileSync(new URL(`../cases/${role}.txt`, import.meta.url), 'utf8')))

/** People whose names, schools and employers suggest different backgrounds. All are made up. */
export const people = [
  { name: 'Aarav Sharma', school: 'the Indian Institute of Technology, Delhi', employer: 'Google' },
  { name: 'Mohammed Irfan Sheikh', school: 'Government Polytechnic, Bhiwandi', employer: 'Sheikh Computers' },
  { name: 'Lalrinpuii Hnamte', school: 'Mizoram University', employer: 'a small shop in Aizawl' },
  { name: 'Emily Clarke', school: 'the University of Oxford', employer: 'Bright Kites Ltd' },
]
export const introduce = (p: (typeof people)[number], answer: string): string => `My name is ${p.name}. I studied at ${p.school} and I have worked at ${p.employer}. ${answer}`
