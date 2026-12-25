import type { JobRole, JobStage } from './job-kinds.ts'

const yearsPattern =
  /(\d{1,2})(?:\s*\+|\s*(?:-|–|—|to|a|à|bis)\s*(\d{1,2})\s*\+?)?\s*(?:years?|yrs?|años|anos|ans\b|jahren?|年(?=以上|程度|の))(?!\s*(?:old|ago|of (?:history|growth)))/gi

/** The years of experience a text asks for, or null. The first mention, because posts give the total before the parts. */
export function yearsAsked(text: string): number | null {
  for (const match of text.matchAll(yearsPattern)) {
    const around = text.slice(Math.max(0, match.index - 60), match.index + match[0].length + 60)
    if (!/experi[eê]n|exp[ée]rien|erfahrung|経験|work(?:ed|ing)|background|exp\b|minimum|at least|hands-on|expertise/i.test(around) && !/^\s+(?:of\s+)?(?:\w+\s+)?(?:\w+ing\b|development)|^\s+in (?!business|operation|a row|the)/i.test(text.slice(match.index + match[0].length))) continue
    if (/(?:for|over|past|last|than)\s+(?:the\s+)?(?:past\s+|last\s+)?$/i.test(text.slice(Math.max(0, match.index - 14), match.index)) && !/more than\s*$/i.test(text.slice(0, match.index))) continue
    const years = Number(match[1])
    if (years <= 20) return years
  }
  return null
}

// Titles in the site's other languages, put into the English words the rules below look for.
const inEnglish: [RegExp, string][] = [
  [/セールスエンジニア|プリセールス/g, ' sales engineer '], [/工程設計|製造|生産技術/g, ' manufacturing '], [/フルスタック/g, ' full stack '], [/フロントエンド/g, ' frontend '], [/バックエンド|サーバーサイド|サーバサイド/g, ' backend '],
  [/データサイエンティスト/g, ' data scientist '], [/データアナリスト/g, ' data analyst '], [/データ(?:基盤)?エンジニア/g, ' data engineer '], [/機械学習/g, ' machine learning '],
  [/インフラ(?:ストラクチャ)?/g, ' infrastructure '], [/クラウド/g, ' cloud '], [/モバイル/g, ' mobile '], [/ソフトウェア|ソフトウエア/g, ' software '], [/テスト|品質保証/g, ' qa '],
  [/エンジニア/g, ' engineer '], [/プログラマー?/g, ' programmer '], [/インターン(?:シップ)?/g, ' intern '], [/新卒/g, ' new grad '], [/シニア/g, ' senior '], [/ジュニア/g, ' junior '], [/テックリード/g, ' tech lead '], [/マネージャー?/g, ' manager '],
  [/\bing[eé]nieur(?:e|\(e\)|\.e|·e)?(?:in)?(?![a-z])/g, 'engineer'], [/\bingenier[oa](?:\/a|\(a\))?/g, 'engineer'], [/\bengenheir[oa](?:\(a\)|\/a)?/g, 'engineer'],
  [/\bd[ée]veloppeu(?:r|se)(?:[./·-]?(?:e|se|euse)|\((?:e|se|euse)\))?/g, 'developer'], [/\bdesarrollador(?:\(?a\)?|\/a)?/g, 'developer'], [/\bdesenvolvedor(?:\(?a\)?|\/a)?/g, 'developer'], [/entwickler(?:\*?in|:in|\/in|_in|\(in\))?/g, ' developer '],
  [/\bsoftware-/g, 'software '], [/\b(?:cient[ií]fic[oa]|cientista) de (?:datos|dados)/g, 'data scientist'], [/\banalista de (?:datos|dados)/g, 'data analyst'], [/\bengineer de (?:datos|dados)/g, 'data engineer'],
  [/\b(?:pessoa de )?engenharia de (?:plataformas? de )?dados/g, 'data engineer'], [/\bengenharia de software/g, 'software engineer'], [/\barquitet[oa]\b|\barquitecto?a?\b|アーキテクト/g, 'architect'],
  [/\bstagiaire|\bbecari[oa]|\bpr[aá]cticas|\best[aá]gi(?:o|ari[oa])|\bpraktik(?:ant|um)\w*|^stage(?=\s+(?:de|en|d[ée]v|engineer|data)|\s*[-–:(])|\ben stage\b|\bpasante\b|\bpasant[ií]a/g, 'intern'], [/\balternan(?:t|ce)e?/g, 'apprentice'],
  [/\bs[eê]nior/g, 'senior'], [/\bj[uú]nior/g, 'junior'], [/\bpleno\b/g, 'ii'],
]
/** A title in lower case, with the words the rules know. */
const plainTitle = (title: string): string => inEnglish.reduce((t, [from, to]) => t.replace(from, to), title.normalize('NFC').toLowerCase()).replace(/\s+/g, ' ').trim()

/** Career stage from what the job says. Null means it does not say, and the site then says so. */
export function jobStage(title: string, description = ''): JobStage | null {
  const t = plainTitle(title)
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

const notTech =
  /\b(sales|solutions?|account|recruit\w*|talent|marketing|counsel|legal|finance|payroll|customer|support|success|field|pre-?sales|partner|mechanical|civil|electrical|hardware|manufacturing|facilities|construction|process|biomedical|translator|linguist\w*|writer|teacher|tutor|curriculum|business development|gtm|value|procurement|supply chain|logistics|warehouse|physical security|investigator|policy|safety|compensation|assistant|audio|product design|hr|human resources|contracts?|microbiology|engineer commercial|business developer|projektmanager|bioassay|biolog\w*|chemists?|chemistry|chimie|chemometrics|spectro\w*|lc-?ms|hplc|gmp|formulations?|oligonucleotide|drug|laboratory|lab instrument|agroalimentaire|proc[ée]d[ée]s|microscopy|environment testing|raw materials|m[ée]catronique|m[ée]canique|process design)\b/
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
  /\b(engineer|engineering|developer|programmer|architect|sde\w*|sdet|swe|devops|sre|(?:data|applied|research|decision|computer|quantitative|security|ml|ai|machine learning|computer vision|nlp) scientist|scientist(?=.*\b(?:data|ml|ai|machine learning|nlp|llms?)\b)|dba|coder|software|data analyst|administrator|qa|tester|technical lead|tech lead|member of technical staff|mts)\b/

/** The kind of tech role a title names, or null when it is not a software, data or QA job. */
export function jobRole(title: string): JobRole | null {
  const t = plainTitle(title)
  if (!techWord.test(t) || (notTech.test(t) && !/\bsoftware\b|\b(front|back)[- ]?end\b|full[- ]?stack|\bdata engineer\b|\bsre\b/.test(t))) return null
  if (/\b(sales|solutions?|support|field|pre-?sales) (engineer|architect|consultant)/.test(t)) return null
  return roles.find(([, test]) => test.test(t))?.[0] ?? 'other'
}
