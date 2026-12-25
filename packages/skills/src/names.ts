import { taxonomy } from './taxonomy.ts'

export interface Skill { id: string; name: string; aliases: string[] }

export const skills: Skill[] = taxonomy.trim().split('\n').map((line) => {
  const [id = '', name = '', aliases = ''] = line.split('|')
  return { id, name, aliases: aliases.split(',').map((a) => a.trim()).filter(Boolean) }
})

const names = new Map(skills.map((s) => [s.id, s.name]))
export const skillName = (id: string): string => names.get(id) ?? id
