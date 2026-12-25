import type { FollowUp } from './interview.ts'
import type { Language } from './languages.ts'

export const scores = [1, 2, 3, 4, 5] as const
export type Score = (typeof scores)[number]
/** What an AI said about the answers to one question, after code has checked it. */
export interface Judgement {
  /** Null means there was not enough evidence. A level is never guessed. */
  score: Score | null
  /** The person's own words, exactly as they gave them. Empty without a score. */
  quote: string
  worked: string
  missing: string
  /** A better answer made only from facts they gave. Empty when none could be made. */
  stronger: string
  practise: string
}
export const notEnough: Judgement = { score: null, quote: '', worked: '', missing: '', stronger: '', practise: '' }

/** Everything that can phrase a follow-up or judge answers. The interview works without one. */
export interface InterviewEngine {
  /** Words for a follow-up the state machine has already chosen. Null means use the prepared one. */
  phrase(request: { question: string; follow: FollowUp; answers: string[] }): Promise<string | null>
  judge(request: { question: string; language: Language; answers: Answer[] }): Promise<Judgement>
}
export interface Answer { follow: FollowUp | null; text: string }

/** Counts words. Japanese and Chinese have no spaces, and about two of their letters make a word. */
export function countWords(text: string): number {
  const letters = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]/gu
  return text.replace(letters, ' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length + Math.floor((text.match(letters)?.length ?? 0) / 2)
}
const small = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
function numbersIn(text: string): Set<string> {
  const plain = text.toLowerCase().replace(/(\d),(?=\d{2,3}\b)/g, '$1')
  const words = (plain.match(/[a-z]+/g) ?? []).flatMap((w) => (small.includes(w) ? [String(small.indexOf(w))] : []))
  return new Set([...(plain.match(/\d+(?:\.\d+)?/g) ?? []), ...words])
}
/** Marks left by withoutNames. */
const mark = /\[(?:name|school|employer|contact)\]/

/** Whether a quote really is the person's own words, and enough of them to mean something. */
export function isTheirWords(quote: string, answers: readonly string[]): boolean {
  if (!quote.trim() || mark.test(quote)) return false
  return answers.some((a) => a.includes(quote) && (countWords(quote) >= 4 || quote.trim() === a.trim()))
}
/** The numbers and technologies in a rewritten answer that the person never mentioned. */
export function addedFacts(stronger: string, said: string, findSkills: (text: string) => string[]): string[] {
  const numbers = numbersIn(said)
  const skills = findSkills(said)
  // "One" is mostly not a count, as in "one of the pages".
  return [...[...numbersIn(stronger)].filter((n) => n !== '1' && !numbers.has(n)), ...findSkills(stronger).filter((s) => !skills.includes(s))]
}

/** Why a judgement cannot be used, in words that help a second try, or null when it can. */
export function whatIsWrong(j: Judgement, answers: readonly string[], question: string, findSkills: (text: string) => string[]): string | null {
  if (j.score === null) return null
  if (!isTheirWords(j.quote, answers)) return 'The quote was not an exact copy of at least four words in a row from one answer.'
  const added = addedFacts(j.stronger, `${question}\n${answers.join('\n')}`, findSkills)
  return added.length ? `The stronger version contained facts the person did not give: ${added.join(', ')}.` : null
}
/**
 * What is shown after the last try. Without a real quote there is no level, and a stronger version
 * with invented facts is left out.
 */
export function settle(j: Judgement, answers: readonly string[], question: string, findSkills: (text: string) => string[]): Judgement {
  if (j.score === null || !isTheirWords(j.quote, answers)) return notEnough
  return whatIsWrong(j, answers, question, findSkills) ? { ...j, stronger: '' } : j
}

const word = "\\p{Lu}[\\p{L}\\p{M}\\d&.'’-]*"
const phrase = `${word}(?: (?:of|and|for|&) ${word}| ${word}){0,5}`
const pattern = (source: string, flags = 'gu') => new RegExp(source, flags)
const contact = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\b(?:https?:\/\/|www\.)\S+|\b(?:linkedin|github)\.com\/\S+|(?<!\d)\+?\d[\d ()-]{8,14}\d(?!\d)/gi
const introduced = /* @__PURE__ */ pattern(`(\\b(?:[Mm]y (?:good |full )?name is|[Nn]ame's|[Mm]yself|[Tt]his is|I am|I'm|I’m|[Pp]eople call me|[Cc]all me) )(?:(?:Mr|Ms|Mrs|Dr)\\.? )?(${word}(?: ${word}){0,3})`)
const spelled = /(\bmy (?:good |full )?name is )(?!\[)([\p{Ll}\p{M}]+)/gu
const place = 'University|College|Institute|School|Academy|Vidyalaya|Polytechnic|Vidyapeeth'
const schools = [
  /* @__PURE__ */ pattern(`\\b(?:${word} ){0,5}(?:${place})\\b(?: (?:of|for) ${word}(?:(?: and| of)? ${word}){0,4})?(?:,? (?:Of|In) ${word})?`),
  /\b(?:IIT|NIT|IIIT|BITS|VIT|SRM|MIT|IISc|JNTU|DTU|NSUT|LPU|COEP|VJTI|IGNOU)\b(?:[ -]\p{Lu}\p{Ll}+)?/gu,
]
const employers = [
  /\b(?:TCS|Tata Consultancy Services|Infosys|Wipro|Accenture|Cognizant|Capgemini|HCL(?:Tech)?|Tech Mahindra|Flipkart|Zoho|Swiggy|Zomato|Paytm|Razorpay|Freshworks|Deloitte|PhonePe|Meesho)\b/g,
  /* @__PURE__ */ pattern(`\\b(?:${word} ){1,4}(?:Pvt\\.?(?: Ltd\\.?)?|Private Limited|Limited|Ltd\\.?|Inc\\.?|LLP|LLC|GmbH|Technologies|Infotech|Softwares?|Solutions|Labs)(?=[\\s,.;]|$)`),
]
const workedAt = /* @__PURE__ */ pattern(`(\\b(?:(?:[Ww]ork(?:ed|ing|s)?|[Ii]ntern(?:ed|ing|ship)?|[Jj]ob|[Rr]ole|[Ee]mployed|[Hh]ired|[Pp]laced|[Dd]eveloper|[Ee]ngineer|[Tt]ester|[Aa]nalyst) (?:at|with|for|in|by)|[Jj]oined|[Ll]eft|[Aa]t) )(${phrase})`)

/**
 * Takes out names, schools, employers and contact details, so that a judge never sees them.
 * It looks for the ways people say them. It can miss some, so the judge is also told to ignore them.
 * Technologies are evidence, so they stay.
 */
export function withoutNames(text: string, findSkills: (text: string) => string[]): string {
  const unlessSkill = (put: string) => (all: string, before: string, name: string) => (findSkills(name).length ? all : `${before}${put}`)
  let clean = text.replace(contact, '[contact]')
  for (const s of schools) clean = clean.replace(s, '[school]')
  for (const e of employers) clean = clean.replace(e, (all) => (findSkills(all).length ? all : '[employer]'))
  return clean.replace(introduced, unlessSkill('[name]')).replace(spelled, '$1[name]').replace(workedAt, unlessSkill('[employer]'))
}
