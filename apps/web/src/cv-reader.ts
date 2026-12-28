import { readCv, type CvFacts } from '@prologue/core'
import { findSkills } from '@prologue/skills'
import { readCvFile } from './cv-file.ts'

export { CvError } from './cv-file.ts'
export const readFacts = async (file: File): Promise<CvFacts> => readCv(await readCvFile(file), findSkills, new Date())
