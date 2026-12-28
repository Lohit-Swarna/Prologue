import { cvSections, type CvFacts } from './cv-facts.ts'
import { readCities } from './countries.ts'
import { emptyProfile, personStages, targetRoles, type Profile } from './matching.ts'

export const cvProblems = ['type', 'size', 'encrypted', 'scanned', 'empty', 'broken', 'load'] as const
export type CvProblem = (typeof cvProblems)[number]
export const setupSteps = ['start', 'reading', 'problem', 'ready'] as const
export type SetupStep = (typeof setupSteps)[number]

export interface Setup {
  step: SetupStep
  profile: Profile
  problem: CvProblem | null
  /** What a CV showed: its file name, and where each skill came from. */
  cv: { name: string; from: Record<string, CvFacts['skills'][number]['from']> } | null
}
export const newSetup: Setup = { step: 'start', profile: emptyProfile, problem: null, cv: null }

export type SetupEvent =
  | { type: 'chooseCv' }
  | { type: 'cvRead'; name: string; facts: CvFacts }
  | { type: 'cvFailed'; problem: CvProblem }
  | { type: 'typeInstead' }
  | { type: 'edit'; change: Partial<Profile> }

/** Set-up: a resume is read, then everything is on one screen. Events that make no sense in a step change nothing. */
export function setup(state: Setup, event: SetupEvent): Setup {
  switch (event.type) {
    case 'chooseCv':
      return { ...state, step: 'reading', problem: null }
    case 'cvRead': {
      if (state.step !== 'reading') return state
      const { facts } = event
      const profile: Profile = {
        ...state.profile, stage: facts.stage ?? state.profile.stage, role: facts.role ?? state.profile.role,
        skills: [...new Set([...facts.skills.map((s) => s.id), ...state.profile.skills])],
        cities: state.profile.cities.length ? state.profile.cities : facts.cities,
        // A city on a resume does not mean "no remote work". It is a chip they can take away.
        remote: state.profile.remote || (!state.profile.cities.length && facts.cities.length > 0),
      }
      return { ...state, step: 'ready', profile, cv: { name: event.name, from: Object.fromEntries(facts.skills.map((s) => [s.id, s.from])) } }
    }
    case 'cvFailed':
      return state.step === 'reading' ? { ...state, step: 'problem', problem: event.problem } : state
    case 'typeInstead':
      return { ...state, step: 'ready', problem: null }
    case 'edit':
      return { ...state, profile: { ...state.profile, ...event.change } }
  }
}

const record = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {})
const texts = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.length < 40).slice(0, 200) : [])

/**
 * Reads a saved set-up, which may come from a file someone was sent, so every part is checked.
 * A refresh while a CV was being read returns to the start, because the file is gone.
 */
export function restoreSetup(saved: unknown): Setup {
  const { step, profile, problem, cv } = record(saved)
  const { stage, role, skills, cities: places, remote } = record(profile)
  // Set-up used to ask one question at a time.
  const known = ['stage', 'role', 'skills', 'places'].some((s) => s === step) ? 'ready' : setupSteps.find((s) => s === step)
  const reason = cvProblems.find((p) => p === problem) ?? null
  const { name, from } = record(cv)
  return {
    step: !known || known === 'reading' || (known === 'problem' && !reason) ? 'start' : known,
    problem: reason,
    profile: {
      stage: personStages.find((s) => s === stage) ?? null, role: targetRoles.find((r) => r === role) ?? null,
      skills: [...new Set(texts(skills))], cities: readCities(texts(places)), remote: remote === true,
    },
    cv: typeof name === 'string' ? { name: name.slice(0, 120), from: Object.fromEntries(Object.entries(record(from)).map(([id, parts]) => [id, cvSections.filter((s) => texts(parts).includes(s))])) } : null,
  }
}
/** Enough to compare jobs with. */
export const canMatch = (profile: Profile): boolean => profile.stage !== null && profile.skills.length > 0
