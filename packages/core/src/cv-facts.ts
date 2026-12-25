import type { City } from './countries.ts'
import type { PersonStage, TargetRole } from './matching.ts'

// Apart from the reader itself, which only the profile page needs.
export const cvSections = ['work', 'internship', 'project', 'open-source', 'education', 'skills', 'other'] as const
export type CvSection = (typeof cvSections)[number]
export interface CvFacts {
  stage: PersonStage | null
  role: TargetRole | null
  /** Each skill, with the parts of the CV that show it, strongest first. */
  skills: { id: string; from: CvSection[] }[]
  cities: City[]
}
