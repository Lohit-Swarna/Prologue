import { skills } from '@prologue/skills/names'

const known = new Map(skills.flatMap((s) => [s.name, s.id, ...s.aliases].map((n) => [n.replace(/^=/, '').toLowerCase(), s.id] as const)))
/** Topics are written with hyphens: "machine-learning". */
const skillOf = (word: string) => known.get(word.toLowerCase()) ?? known.get(word.toLowerCase().replaceAll('-', ' '))

/** Skills named by the languages and topics of someone's own public projects, most used first. Forks do not count. */
export async function githubSkills(user: string, fetch: typeof globalThis.fetch = globalThis.fetch): Promise<string[] | 'unknown' | 'busy'> {
  const response = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=100&sort=pushed`, { headers: { accept: 'application/vnd.github+json' } })
  if (response.status === 404) return 'unknown'
  // GitHub allows 60 of these an hour from one address.
  if (response.status === 403 || response.status === 429) return 'busy'
  if (!response.ok) throw new Error(`GitHub ${response.status}`)
  const counts = new Map<string, number>()
  for (const repo of (await response.json()) as { fork?: boolean; language?: string | null; topics?: string[] }[]) {
    if (repo.fork) continue
    for (const id of new Set([repo.language ?? '', ...(repo.topics ?? [])].map(skillOf))) if (id) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return [...counts].sort((a, b) => b[1] - a[1]).map(([id]) => id)
}
