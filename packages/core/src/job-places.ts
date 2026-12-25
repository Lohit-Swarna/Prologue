import type { Country } from './countries.ts'

// What names each country in a job's place. Read once, when jobs are collected, and never by a browser.
const names: Record<Country, RegExp> = {
  in: /\b(india|ind|karnataka|maharashtra|telangana|tamil nadu|haryana|uttar pradesh|pan-india)\b/i,
  jp: /\bjapan\b|日本|\bjapón\b/i,
  es: /\b(spain|españa)\b/i,
  mx: /\bm[eé]xico\b(?<!new mexico)/i,
  ar: /\bargentina\b/i,
  co: /\bcolombia\b/i,
  cl: /\bchile\b/i,
  pe: /\b(peru|perú)(?![a-z])/i,
  uy: /\buruguay\b/i,
  br: /\bbra[sz]il\b/i,
  pt: /\bportugal\b/i,
  fr: /\bfrance\b/i,
  de: /\b(germany|deutschland|DACH)\b/i,
  at: /\b(austria|österreich|DACH)\b/i,
  ch: /\b(switzerland|schweiz|suisse|DACH)\b/i,
  be: /\b(belgium|belgique|benelux)\b/i,
  nl: /\b(netherlands|benelux)\b/i,
  gb: /\b(united kingdom|great britain|england|scotland|wales|northern ireland|uk|u\.k\.)(?![a-z])(?<!new south wales)/i,
  ie: /(?<!northern )\bireland\b/i,
  it: /\b(italy|italia)\b/i,
  pl: /\bpoland\b/i,
  cz: /\b(czech republic|czechia)\b/i,
  ro: /\bromania\b/i,
  hu: /\bhungary\b/i,
  gr: /\bgreece\b/i,
  rs: /\bserbia\b/i,
  bg: /\bbulgaria\b/i,
  se: /\bsweden\b/i,
  no: /\bnorway\b/i,
  dk: /\bdenmark\b/i,
  fi: /\bfinland\b/i,
  us: /\b(united states|usa|u\.s\.a?\.?|namer|north america|americas)(?![a-z])/i,
  ca: /\b(canada|namer|north america|americas)\b/i,
  au: /\b(australia|ANZ)\b/i,
  nz: /\b(new zealand|ANZ)\b/i,
  sg: /\bsingapore\b/i,
  kr: /\b(south korea|korea)\b/i,
  tw: /\btaiwan\b/i,
  hk: /\bhong kong\b/i,
  cn: /(?<!SAR )\bchina\b/i,
  id: /\bindonesia\b/i,
  my: /\bmalaysia\b/i,
  ph: /\bphilippines\b/i,
  th: /\bthailand\b/i,
  vn: /\bviet ?nam\b/i,
  ae: /\b(united arab emirates|uae)\b/i,
  il: /\bisrael\b/i,
  tr: /\b(turkey|türkiye)(?![a-z])/i,
}
// Two capitals. "IN" and "CA" are also a state of the United States, so they are left out.
const codes = /(?:^|[\s,(/-])(US|UK|GB|DE|FR|ES|JP|KR|SG|AU|PL|NL|BR|MX|IE|CH|IT|SE|DK)(?=$|[\s,:;)/-])/g
const states = /,\s*(A[LKZR]|C[AOT]|DE|FL|GA|HI|I[DLNA]|K[SY]|LA|M[EDAINSOT]|N[EVHJMYCD]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[TA]|W[AVIY]|D\.?C\.?)(?=$|[\s,)])/
// Asked only when no country is named, because there is a Dublin in California and a Cambridge in Massachusetts.
const cityNames: Partial<Record<Country, RegExp>> = {
  in: /\b(bengaluru|bangalore|hyderabad|pune|mumbai|gurugram|gurgaon|noida|chennai|delhi|ncr|kolkata|ahmedabad|jaipur|kochi|coimbatore|indore|chandigarh|mohali|lucknow|trivandrum|thiruvananthapuram)\b/i,
  jp: /\b(tokyo|osaka|kyoto|fukuoka|nagoya|yokohama|sapporo)\b|東京|大阪|京都|福岡|名古屋|横浜|札幌|北海道|[都道府県]/i,
  es: /\b(madrid|barcelona|valencia|sevilla|málaga|malaga|bilbao)\b/i,
  mx: /\b(cdmx|ciudad de m[eé]xico|guadalajara|monterrey)\b/i, ar: /\b(buenos aires|caba)\b/i, co: /\bbogot[aá](?![a-z])|\bmedell[ií]n\b/i, cl: /\bsantiago\b/i, pe: /\blima\b/i, uy: /\bmontevideo\b/i,
  br: /\b(s[aã]o paulo|rio de janeiro|belo horizonte|curitiba|florian[oó]polis|porto alegre|recife|campinas)\b/i, pt: /\b(lisbon|lisboa|porto)\b(?! alegre)/i,
  fr: /\b(paris|lyon|nantes|toulouse|bordeaux|lille|montpellier|rennes)\b/i,
  de: /\b(berlin|munich|münchen|hamburg|cologne|köln|frankfurt|stuttgart|düsseldorf|leipzig|ottobrunn|karlsruhe|dresden)\b/i,
  at: /\b(vienna|wien)\b/i, ch: /\b(zurich|zürich|geneva|lausanne)\b/i, be: /\b(brussels|ghent|antwerp)\b/i, nl: /\b(amsterdam|rotterdam|utrecht|eindhoven)\b/i,
  gb: /\b(london|manchester|edinburgh|bristol|leeds|glasgow|belfast)\b(?!,? ontario)/i, ie: /\b(dublin|cork|galway)\b/i, it: /\b(milan|milano|rome|roma|turin)\b/i,
  pl: /\b(warsaw|krak[oó]w|wroc[lł]aw|gda[nń]sk)(?![a-z])/i, cz: /\b(prague|brno)\b/i, ro: /\b(bucharest|cluj)\b/i, hu: /\bbudapest\b/i, gr: /\b(athens|thessaloniki)\b/i, rs: /\bbelgrade\b/i, bg: /\bsofia\b/i,
  se: /\b(stockholm|gothenburg|malm[oö])(?![a-z])/i, no: /\boslo\b/i, dk: /\b(copenhagen|aarhus)\b/i, fi: /\bhelsinki\b/i,
  us: /\b(san francisco|new york|nyc|seattle|chicago|boston|austin|denver|los angeles|mountain view|palo alto|menlo park|sunnyvale|san jose|santa clara|bellevue|washington|atlanta|dallas|houston|miami|san diego|phoenix|detroit|charlotte|pittsburgh|philadelphia|portland|salt lake city|bay area|california|texas|massachusetts|virginia|maryland|new jersey|north carolina|colorado|oregon|florida|illinois|wisconsin)\b/i,
  ca: /\b(toronto|vancouver|montr[eé]al|ottawa|calgary|waterloo|ontario|british columbia|quebec)\b/i, au: /\b(sydney|melbourne|brisbane|perth|adelaide|canberra)\b/i, nz: /\b(auckland|wellington)\b/i,
  kr: /\bseoul\b/i, tw: /\btaipei\b/i, cn: /\b(beijing|shanghai|shenzhen|hangzhou)\b/i, id: /\bjakarta\b/i, my: /\bkuala lumpur\b/i, ph: /\b(manila|makati|taguig|cebu)\b/i, th: /\bbangkok\b/i,
  vn: /\b(hanoi|ha noi|ho chi minh|hồ chí minh)(?![a-z])/i, ae: /\b(dubai|abu dhabi)\b/i, il: /\b(tel aviv|haifa|jerusalem)\b/i, tr: /\b(istanbul|ankara)\b/i,
}
// Regions count only for remote work. An office in "Europe" is somewhere, but the post does not say where.
const eu: Country[] = ['es', 'pt', 'fr', 'de', 'at', 'be', 'nl', 'ie', 'it', 'pl', 'cz', 'ro', 'hu', 'gr', 'bg', 'se', 'dk', 'fi']
const europe: Country[] = [...eu, 'gb', 'ch', 'no', 'rs']
const regions: [RegExp, Country[]][] = [
  [/\b(europe|emea|cet)\b/i, europe], [/\b(eu|european union)\b/i, eu], [/\b(latam|latin america|americas)\b/i, ['mx', 'ar', 'co', 'cl', 'pe', 'uy', 'br']],
  [/\b(apac|asia|asia[- ]pacific)\b/i, ['in', 'jp', 'au', 'nz', 'sg', 'kr', 'tw', 'hk', 'cn', 'id', 'my', 'ph', 'th', 'vn']],
]
const remoteWord = /\b(remote|remoto|anywhere|work from home|home[- ]based|wfh|distributed)\b|リモート/i
const anywhere = /\b(remote|remoto|anywhere|work from home|home[- ]based|wfh|distributed|fully|global|globally|worldwide|world|in|the|first)\b|リモート/gi

const all = Object.keys(names) as Country[]
const codeOf: Record<string, Country> = { UK: 'gb' }
function countriesNamed(place: string): Country[] {
  const found = new Set(all.filter((c) => names[c].test(place)))
  for (const [, code = ''] of place.matchAll(codes)) found.add(codeOf[code] ?? (code.toLowerCase() as Country))
  if (states.test(place)) { found.delete('de'); found.add('us') }
  // Singapore and Hong Kong are also cities, so "London, Singapore" still has a city to read.
  const onlyCities = [...found].every((c) => c === 'sg' || c === 'hk')
  return onlyCities ? [...found, ...all.filter((c) => cityNames[c]?.test(place))] : [...found]
}

export interface JobPlace { countries: Country[]; remote: boolean; /** Remote, and no place narrows it to a country or region. */ open: boolean }
/** Where a job can be done. `home` is used when a company that hires in one country names no place. */
export function jobPlace(places: string[], remoteFlag = false, home: Country | null = null): JobPlace {
  const remote = remoteFlag || places.some((p) => remoteWord.test(p))
  const found = new Set(places.flatMap(countriesNamed))
  if (remote) for (const [region, list] of regions) if (places.some((p) => region.test(p))) list.forEach((c) => found.add(c))
  if (!found.size && home) found.add(home)
  // "Remote; United States" is not open, although one of its places is just "Remote".
  const open = remote && !found.size && places.every((p) => !p.replace(anywhere, '').replace(/[^\p{L}]/gu, ''))
  return { countries: all.filter((c) => found.has(c)), remote, open }
}
