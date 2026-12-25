import { jobRole, yearsAsked } from './job-facts.ts'
import { inCity } from './filters.ts'
import { cities, targetRoles, type City, type PersonStage, type TargetRole } from './matching.ts'

export const cvSections = ['work', 'internship', 'project', 'open-source', 'education', 'skills', 'other'] as const
export type CvSection = (typeof cvSections)[number]
export interface CvFacts {
  stage: PersonStage | null
  role: TargetRole | null
  /** Each skill, with the parts of the CV that show it, strongest first. */
  skills: { id: string; from: CvSection[] }[]
  cities: City[]
}

const headings: [CvSection, RegExp][] = [
  ['internship', /^(?:(?:work|professional|industry) )?internships?(?: experience)?$/],
  ['project', /^(?:(?:academic|personal|key|side|selected|major|college|course|notable) )*projects?(?: (?:work|experience))?$/],
  ['open-source', /^open[- ]source(?: (?:work|contributions?|experience|projects?))?$/],
  ['work', /^(?:(?:work|professional|relevant|industry|employment|career) )*(?:experience|history|employment)$/],
  ['education', /^(?:education(?:al)?(?: (?:background|qualifications?|details))?|academics?(?: background)?|(?:relevant )?course ?work|qualifications?)$/],
  ['skills', /^(?:(?:technical|key|core|professional) )*(?:skills?|technologies|tech stack|competencies)(?: (?:and|&) \w+)*$/],
  ['other', /^(?:summary|profile|about(?: me)?|objective|career objective|achievements?|awards?(?: (?:and|&) \w+)*|certifications?|hobbies|interests|languages|publications?|activities|extracurriculars?|positions? of responsibility|leadership|references|declaration)$/],
]
function headingOf(line: string): CvSection | null {
  const text = line.toLowerCase().replace(/[^a-z&\- ]/g, ' ').replace(/\s+/g, ' ').trim()
  return text.length > 40 ? null : (headings.find(([, test]) => test.test(text))?.[0] ?? null)
}

const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const date = "(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?,?[ '’]*|(\\d{1,2})[/.])?((?:19|20)\\d{2})"
const rangePattern = /* @__PURE__ */ new RegExp(`${date}\\s*(?:-|–|—|to|until)+\\s*(?:(present|current|now|today|ongoing|till date)|${date})`, 'gi')

/** Date ranges in a line, in months since year 0. The end is null when it is still going on. */
function rangesIn(line: string): { start: number; end: number | null }[] {
  const at = (name: string | undefined, number: string | undefined, year: string | undefined, fallback: number) =>
    Number(year) * 12 + (name ? months.indexOf(name.toLowerCase()) : number ? Math.min(12, Math.max(1, Number(number))) - 1 : fallback)
  return [...line.matchAll(rangePattern)].map((m) => ({ start: at(m[1], m[2], m[3], 0), end: m[4] ? null : at(m[5], m[6], m[7], m[5] || m[6] ? 0 : 0) }))
}

/** Months covered by any of the ranges, so jobs held at the same time count once. */
function monthsCovered(ranges: { start: number; end: number }[]): number {
  let total = 0
  let reached = -Infinity
  for (const { start, end } of [...ranges].sort((a, b) => a.start - b.start)) {
    total += Math.max(0, end - Math.max(start, reached))
    reached = Math.max(reached, end)
  }
  return total
}

const strength: CvSection[] = ['work', 'internship', 'open-source', 'project', 'education', 'skills', 'other']
const signs: [TargetRole, string[]][] = [
  ['frontend', ['react', 'angular', 'vue', 'svelte', 'nextjs', 'html', 'css', 'tailwind', 'redux']],
  ['mobile', ['android', 'ios', 'kotlin', 'swift', 'flutter', 'react-native', 'dart']],
  ['ai-ml', ['pytorch', 'tensorflow', 'machine-learning', 'deep-learning', 'nlp', 'computer-vision', 'llm', 'rag', 'scikit-learn', 'langchain']],
  ['data', ['spark', 'airflow', 'dbt', 'snowflake', 'tableau', 'power-bi', 'pandas', 'hadoop', 'bigquery', 'excel']],
  ['devops', ['kubernetes', 'terraform', 'ansible', 'helm', 'jenkins', 'prometheus', 'grafana', 'docker', 'linux']],
  ['qa', ['selenium', 'cypress', 'playwright', 'appium', 'junit', 'postman', 'jmeter', 'webdriverio']],
  ['backend', ['java', 'spring', 'nodejs', 'express', 'nestjs', 'mongodb', 'flask', 'django', 'fastapi', 'go', 'postgresql', 'mysql', 'kafka', 'microservices', 'redis']],
]

/**
 * Reads facts from a CV's text. The text is untrusted: it is only ever compared with known words,
 * so nothing in it can act as an instruction.
 */
export function readCv(text: string, findSkills: (text: string) => string[], now: Date): CvFacts {
  const today = now.getUTCFullYear() * 12 + now.getUTCMonth()
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const parts: { section: CvSection; lines: string[] }[] = [{ section: 'other', lines: [] }]
  for (const line of lines) {
    const section = headingOf(line)
    if (section) parts.push({ section, lines: [] })
    else parts.at(-1)?.lines.push(line)
  }

  const found = new Map<string, Set<CvSection>>()
  const work: { start: number; end: number }[] = []
  let interning = false
  let studyEnds: number | null = null
  let title: string | null = null
  const see = (section: CvSection, body: string) => {
    for (const id of findSkills(body)) found.set(id, (found.get(id) ?? new Set()).add(section))
  }
  for (const part of parts) {
    if (part.section !== 'work' && part.section !== 'internship') see(part.section, part.lines.join('\n'))
    if (part.section === 'education') {
      for (const line of part.lines) {
        for (const r of rangesIn(line)) studyEnds = Math.max(studyEnds ?? 0, r.end ?? today + 12)
        const expected = /(?:expected|graduat\w+|class of|batch of)\D{0,20}((?:19|20)\d{2})/i.exec(line)
        if (expected) studyEnds = Math.max(studyEnds ?? 0, Number(expected[1]) * 12 + 5)
      }
    }
    if (part.section !== 'work' && part.section !== 'internship') continue
    // A job starts near its dates. Its title is on that line or the ones beside it.
    let intern = part.section === 'internship'
    const internLines: string[] = []
    const workLines: string[] = []
    part.lines.forEach((line, i) => {
      const next = part.lines[i + 1] ?? ''
      const startsJob = rangesIn(line).length > 0 || (rangesIn(next).length > 0 && line.length < 90)
      if (startsJob && part.section === 'work') intern = /\bintern(ship)?\b|\btrainee\b/i.test(rangesIn(line).length ? `${part.lines[i - 1] ?? ''} ${line} ${next.length < 60 ? next : ''}` : `${line} ${next}`)
      for (const r of rangesIn(line)) {
        if (intern) interning ||= r.end === null || r.end >= today
        else work.push({ start: r.start, end: Math.min(r.end ?? today, today) })
      }
      if (startsJob && !intern) title ??= jobRole(line) ? line : null
      ;(intern ? internLines : workLines).push(line)
    })
    if (internLines.length) see('internship', internLines.join('\n'))
    if (workLines.length) see('work', workLines.join('\n'))
  }

  const top = lines.slice(0, 12).join('\n')
  const years = work.length ? monthsCovered(work) / 12 : (yearsAsked(top) ?? 0)
  const stage = stageFrom(years, title ?? '', studyEnds, interning, today, lines.length > 0 && parts.length > 1)

  const skills = [...found].map(([id, from]) => ({ id, from: strength.filter((s) => from.has(s)) }))
    .sort((a, b) => strength.indexOf(a.from[0] ?? 'other') - strength.indexOf(b.from[0] ?? 'other') || a.id.localeCompare(b.id))
  const named = [title, ...lines.slice(0, 5)].map((l) => (l ? jobRole(l) : null)).find((r) => r !== null && r !== 'other')
  return {
    stage, skills, role: targetRoles.find((r) => r === named) ?? roleFrom(new Set(found.keys())),
    cities: cities.filter((c) => c !== 'india' && inCity(lines.slice(0, 6), c)),
  }
}

function stageFrom(years: number, title: string, studyEnds: number | null, interning: boolean, today: number, structured: boolean): PersonStage | null {
  if (studyEnds !== null && studyEnds > today && years < 1) return interning ? 'intern' : 'student'
  if (years >= 4 && /\b(lead|manager|head|director|principal)\b/i.test(title)) return 'lead'
  if (years >= 7) return 'senior'
  if (years >= 3) return 'mid'
  if (years >= 1) return 'early'
  if (interning) return 'intern'
  return years > 0 || studyEnds !== null || structured ? 'fresher' : null
}

function roleFrom(skills: Set<string>): TargetRole | null {
  const counts = signs.map(([role, ids]) => ({ role, count: ids.filter((id) => skills.has(id)).length }))
  const count = (role: TargetRole) => counts.find((c) => c.role === role)?.count ?? 0
  if (count('frontend') >= 1 && count('backend') >= 1 && count('frontend') + count('backend') >= 3) return 'full-stack'
  const best = counts.sort((a, b) => b.count - a.count)[0]
  return best && best.count >= 2 ? best.role : null
}
