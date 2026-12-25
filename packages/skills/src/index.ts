import { skillName, skills } from './names.ts'

export * from './names.ts'

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const before = '(?<![\\p{L}\\p{N}_.+#@-])'
// "LLM-based" names a skill. "react-native" is another one.
const after = '(?![\\p{L}\\p{N}_+#]|\\.\\p{L}|-(?!(?:based|powered|driven|hosted|backed|focused|related)\\b)\\p{L})'

// Single-word names that need company to count. "Go" beside another language, or after "in", is the
// language. "Go to market" is not. The same goes for C and R.
const needContext = new Set(['go', 'c', 'r'])

const loose = new Map<string, string>()
const exact = new Map<string, string>()
for (const skill of skills) {
  for (const alias of [skill.name, ...skill.aliases]) {
    if (alias.startsWith('=')) exact.set(alias.slice(1), skill.id)
    else if (!needContext.has(alias.toLowerCase())) loose.set(alias.toLowerCase(), skill.id)
  }
}
// A name that also has an exact spelling must not match loosely, or "react quickly" would count.
for (const alias of exact.keys()) if (loose.get(alias.toLowerCase()) === exact.get(alias)) loose.delete(alias.toLowerCase())

const spellings = [...new Set([...loose.keys(), ...[...exact.keys()].map((a) => a.toLowerCase())])]
  .sort((a, b) => b.length - a.length)
const pattern = new RegExp(`${before}(?:${spellings.map(escape).join('|')})${after}`, 'giu')

const separator = '\\s*(?:,|/|\\||;|&|\\bor\\b|\\band\\b)\\s*'
const short: [string, RegExp][] = [
  ['go', 'Go'],
  ['c', 'C'],
  ['r', 'R'],
].map(([id = '', word = '']) => [
  id,
  new RegExp(`(?:\\b(?:in|with|using|know|languages?:?|like|as|of)\\s+|§${separator})${word}(?=[\\s,./;:)|]|$)(?!\\s+(?:to|for|live|above|beyond|ahead|through|&)\\b)|(?<![\\w&+#])${word}${separator}§|\\b${word} (?:[Dd]eveloper|[Ee]ngineer|[Pp]rogrammer|microservices|services|backend)`, 'g'),
])

/** The skills a job asks for. The company's own name is left out, because its posts always mention it. */
export function findJobSkills(title: string, text: string, company: string): string[] {
  const own = company.toLowerCase()
  return findSkills(`${title}. ${text}`).filter((id) => skillName(id).toLowerCase() !== own)
}

/** Finds the skills a text names. The result is sorted, so equal texts give equal results. */
export function findSkills(text: string): string[] {
  const found = new Set<string>()
  // Known names become a marker, so "Go" can be recognised by its neighbours.
  const marked = text.replace(pattern, (match) => {
    const id = exact.get(match) ?? loose.get(match.toLowerCase())
    if (!id) return match
    found.add(id)
    return '§'
  })
  // Twice, because "Go, C and Python" only shows C and then Go to be languages in turn.
  let rest = marked
  for (let round = 0; round < 2; round++) {
    for (const [id, test] of short) {
      rest = rest.replace(test, (match) => {
        found.add(id)
        return match.replace(new RegExp(`\\b${id.toUpperCase()}\\b|\\bGo\\b`), '§')
      })
    }
  }
  return [...found].sort()
}
