import { taxonomy } from './taxonomy.ts'

export interface Skill { id: string; name: string; aliases: string[] }

export const skills: Skill[] = taxonomy.trim().split('\n').map((line) => {
  const [id = '', name = '', aliases = ''] = line.split('|')
  return { id, name, aliases: aliases.split(',').map((a) => a.trim()).filter(Boolean) }
})

const names = new Map(skills.map((s) => [s.id, s.name]))
export const skillName = (id: string): string => names.get(id) ?? id

// Knowing the first means knowing the rest. Kept to pairs nobody would dispute.
const includes: Record<string, string[]> = {
  typescript: ['javascript'], react: ['javascript', 'html', 'css'], nextjs: ['react'], redux: ['react'], angular: ['typescript', 'html', 'css'],
  vue: ['javascript', 'html', 'css'], svelte: ['javascript', 'html', 'css'], 'react-native': ['react'], tailwind: ['css'],
  nodejs: ['javascript'], express: ['nodejs', 'rest'], nestjs: ['nodejs', 'typescript', 'rest'], django: ['python'], flask: ['python'], fastapi: ['python', 'rest'],
  spring: ['java'], hibernate: ['java'], laravel: ['php'], rails: ['ruby'], flutter: ['dart'], dotnet: ['csharp'],
  postgresql: ['sql'], mysql: ['sql'], 'sql-server': ['sql'], oracle: ['sql'], pandas: ['python'], numpy: ['python'], pytorch: ['python'], 'scikit-learn': ['python', 'machine-learning'],
  'deep-learning': ['machine-learning'], 'github-actions': ['cicd', 'git'], 'gitlab-ci': ['cicd', 'git'], jenkins: ['cicd'], helm: ['kubernetes'], kubernetes: ['docker'], rag: ['llm'], langchain: ['llm'],
}
/** The skills, and those they include. */
export function withIncluded(ids: string[]): string[] {
  const all = new Set(ids)
  for (const id of all) for (const more of includes[id] ?? []) all.add(more)
  return [...all]
}
