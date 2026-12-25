export const jobStages = ['intern', 'fresher', 'early', 'mid', 'senior', 'lead'] as const
export type JobStage = (typeof jobStages)[number]

const yearsPattern =
  /(\d{1,2})(?:\s*\+|\s*(?:-|–|—|to)\s*(\d{1,2})\s*\+?)?\s*(?:years?|yrs?)(?!\s*(?:old|ago|of (?:history|growth)))/gi

/** The years of experience a text asks for, or null. The first mention, because posts give the total before the parts. */
export function yearsAsked(text: string): number | null {
  for (const match of text.matchAll(yearsPattern)) {
    const around = text.slice(Math.max(0, match.index - 60), match.index + match[0].length + 60)
    if (!/experien|work(?:ed|ing)|background|exp\b|minimum|at least|hands-on|expertise/i.test(around) && !/^\s+(?:of\s+)?(?:\w+\s+)?(?:\w+ing\b|development)|^\s+in (?!business|operation|a row|the)/i.test(text.slice(match.index + match[0].length))) continue
    if (/(?:for|over|past|last|than)\s+(?:the\s+)?(?:past\s+|last\s+)?$/i.test(text.slice(Math.max(0, match.index - 14), match.index)) && !/more than\s*$/i.test(text.slice(0, match.index))) continue
    const years = Number(match[1])
    if (years <= 20) return years
  }
  return null
}

/** Career stage from what the job says. Null means it does not say, and the site then says so. */
export function jobStage(title: string, description = ''): JobStage | null {
  const t = title.toLowerCase()
  if (/\b(intern|interns|internship|trainee|apprentice|working student|werkstudent)\b/.test(t)) return 'intern'
  if (/\b(manager|director|head|vp|vice president|cto|chief)\b/.test(t)) return 'lead'
  if (/\b(new grad|graduate|fresher|freshers|campus|entry[- ]level)\b/.test(t)) return 'fresher'
  if (/\b(lead|principal|distinguished|fellow)\b/.test(t)) return 'lead'
  const years = yearsAsked(description)
  // "Member of technical staff" is a title at every level.
  if (/(?<!technical )\bstaff\b/.test(t) || (years === null && /\barchitect\b/.test(t))) return 'senior'
  if (years !== null) {
    if (/\b(senior|sr)\b/.test(t)) return years >= 7 ? 'senior' : 'mid'
    return years === 0 ? 'fresher' : years < 3 ? 'early' : years < 7 ? 'mid' : 'senior'
  }
  if (/\b(senior|sr)\b|\b(iii|iv|[34])\b(?!\+)/.test(t)) return 'senior'
  if (/\b(junior|jr|associate)\b|\b(i|1)\b/.test(t)) return 'early'
  if (/\b(ii|2)\b/.test(t)) return 'mid'
  return null
}

export const jobRoles = ['frontend', 'backend', 'full-stack', 'mobile', 'data', 'ai-ml', 'devops', 'qa', 'other'] as const
export type JobRole = (typeof jobRoles)[number]

const notTech =
  /\b(sales|solutions?|account|recruit\w*|talent|marketing|counsel|legal|finance|payroll|customer|support|success|field|pre-?sales|partner|mechanical|civil|electrical|hardware|manufacturing|facilities|construction|process|biomedical|translator|linguist\w*|writer|teacher|tutor|curriculum|business development|gtm|value|procurement|supply chain|logistics|warehouse|physical security|investigator|policy|safety|compensation|assistant|audio|product design|hr|human resources|contracts?|microbiology)\b/
const roles: [JobRole, RegExp][] = [
  ['qa', /\b(qa|sdet|quality (?:assurance|engineer\w*|analyst)|test (?:engineer|automation|lead)|software test\w*|automation (?:test\w*|qa))\b|\bin test\b/],
  ['full-stack', /\bfull[- ]?stack\b/],
  ['frontend', /\b(front[- ]?end|ui (?:engineer|developer)|web (?:engineer|developer)|react|angular)\b/],
  ['mobile', /\b(android|ios|mobile|flutter|react native)\b/],
  ['ai-ml', /\b(machine learning|ml|ai|a\.i\.|deep learning|nlp|computer vision|genai|llm|applied scientist|research (?:engineer|scientist))\b/],
  ['data', /\b(data (?:engineer\w*|scientist|science|analyst|analytics|platform|architect|warehouse|infrastructure)|analytics engineer\w*|database (?:engineer|administrator)|dba|bi (?:developer|engineer)|etl)\b/],
  ['devops', /\b(devops|dev ops|sre|site reliability|platform engineer\w*|cloud (?:engineer|architect|infrastructure)|infrastructure engineer\w*|systems? (?:engineer|administrator)|network engineer|release engineer|production engineer|devsecops|kubernetes)\b/],
  ['backend', /\b(back[- ]?end|java|php|python|golang|node(?:\.?js)?|api)\b|(?:^|[\s(])(?:\.net|dot ?net|asp\.net)\b/],
]
const techWord =
  /\b(engineer|engineering|developer|programmer|architect|sde\w*|sdet|swe|devops|sre|scientist|dba|coder|software|data analyst|administrator|qa|tester|technical lead|tech lead|member of technical staff|mts)\b/

/** The kind of tech role a title names, or null when it is not a software, data or QA job. */
export function jobRole(title: string): JobRole | null {
  const t = title.toLowerCase()
  if (!techWord.test(t) || (notTech.test(t) && !/\bsoftware\b|\b(front|back)[- ]?end\b|full[- ]?stack|\bdata engineer\b|\bsre\b/.test(t))) return null
  if (/\b(sales|solutions?|support|field|pre-?sales) (engineer|architect|consultant)/.test(t)) return null
  return roles.find(([, test]) => test.test(t))?.[0] ?? 'other'
}

const india =
  /\b(india|ind|bengaluru|bangalore|hyderabad|pune|mumbai|gurugram|gurgaon|noida|chennai|delhi|ncr|kolkata|ahmedabad|jaipur|kochi|coimbatore|indore|chandigarh|trivandrum|thiruvananthapuram|karnataka|maharashtra|telangana|tamil nadu|haryana|uttar pradesh)\b/i
const remoteWord = /\b(remote|anywhere|work from home|wfh|distributed)\b/i

/** Where a job can be done, for someone choosing "India" or "Remote". */
export function jobPlace(locations: string[], remoteFlag = false): { india: boolean; remote: boolean; openRemote: boolean } {
  const all = locations.join('; ')
  const remote = remoteFlag || remoteWord.test(all)
  // Open means nothing narrows it to another country: "Remote", "Remote, APAC" or "Remote - India".
  // "Remote; United States" is not open, although one of its places is just "Remote".
  const openRemote = remote && locations.every((l) => {
    const rest = l.replace(/\b(remote|anywhere|work from home|wfh|distributed|fully|global|globally|worldwide|world|apac|asia|pacific|in|the|first)\b/gi, '').replace(/[^\p{L}]/gu, '')
    return rest === '' || india.test(l)
  })
  return { india: india.test(all), remote, openRemote }
}
