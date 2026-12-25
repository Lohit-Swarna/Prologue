/** Countries people can choose, with the time zones by which a device's country is guessed. */
export const countryZones = {
  in: 'Asia/Kolkata Asia/Calcutta',
  jp: 'Asia/Tokyo Japan',
  es: 'Europe/Madrid Atlantic/Canary Africa/Ceuta',
  mx: 'America/Mexico_City America/Monterrey America/Tijuana America/Cancun America/Merida America/Hermosillo America/Chihuahua America/Ciudad_Juarez America/Mazatlan America/Matamoros America/Ojinaga America/Bahia_Banderas',
  ar: 'America/Argentina/Buenos_Aires America/Buenos_Aires America/Argentina/Cordoba America/Argentina/Mendoza America/Argentina/Salta America/Argentina/Tucuman',
  co: 'America/Bogota',
  cl: 'America/Santiago',
  pe: 'America/Lima',
  uy: 'America/Montevideo',
  br: 'America/Sao_Paulo America/Bahia America/Fortaleza America/Recife America/Manaus America/Belem America/Cuiaba America/Campo_Grande America/Porto_Velho America/Rio_Branco America/Maceio America/Araguaina',
  pt: 'Europe/Lisbon Atlantic/Azores Atlantic/Madeira',
  fr: 'Europe/Paris',
  de: 'Europe/Berlin Europe/Busingen',
  at: 'Europe/Vienna',
  ch: 'Europe/Zurich',
  be: 'Europe/Brussels',
  nl: 'Europe/Amsterdam',
  gb: 'Europe/London Europe/Belfast',
  ie: 'Europe/Dublin',
  it: 'Europe/Rome',
  pl: 'Europe/Warsaw',
  cz: 'Europe/Prague',
  ro: 'Europe/Bucharest',
  hu: 'Europe/Budapest',
  gr: 'Europe/Athens',
  rs: 'Europe/Belgrade',
  bg: 'Europe/Sofia',
  se: 'Europe/Stockholm',
  no: 'Europe/Oslo',
  dk: 'Europe/Copenhagen',
  fi: 'Europe/Helsinki',
  us: 'America/New_York America/Chicago America/Denver America/Los_Angeles America/Phoenix America/Anchorage Pacific/Honolulu America/Detroit America/Boise America/Indiana/Indianapolis America/Kentucky/Louisville America/Indianapolis',
  ca: 'America/Toronto America/Vancouver America/Edmonton America/Winnipeg America/Halifax America/Regina America/St_Johns America/Montreal',
  au: 'Australia/Sydney Australia/Melbourne Australia/Brisbane Australia/Perth Australia/Adelaide Australia/Hobart Australia/Darwin',
  nz: 'Pacific/Auckland',
  sg: 'Asia/Singapore',
  kr: 'Asia/Seoul',
  tw: 'Asia/Taipei',
  hk: 'Asia/Hong_Kong',
  cn: 'Asia/Shanghai Asia/Urumqi',
  id: 'Asia/Jakarta Asia/Makassar Asia/Jayapura',
  my: 'Asia/Kuala_Lumpur Asia/Kuching',
  ph: 'Asia/Manila',
  th: 'Asia/Bangkok',
  vn: 'Asia/Ho_Chi_Minh Asia/Saigon',
  ae: 'Asia/Dubai',
  il: 'Asia/Jerusalem Asia/Tel_Aviv',
  tr: 'Europe/Istanbul',
} as const
export type Country = keyof typeof countryZones
export const countries = Object.keys(countryZones) as Country[]
/** "other" is a country that no company here hires in yet. */
export type Home = Country | 'other'
export const homes: Home[] = [...countries, 'other']
export const homeIn = (value: unknown): Home | null => homes.find((c) => c === value) ?? null
/** The country whose jobs are drawn into the page before it runs. */
export const drawnFor: Country = 'in'

/** Cities people can pick, by country. "anywhere" means the whole country. */
export const citiesOf = {
  in: ['bengaluru', 'hyderabad', 'pune', 'mumbai', 'delhi-ncr', 'chennai', 'kolkata'],
  jp: ['tokyo', 'osaka', 'fukuoka'],
  es: ['madrid', 'barcelona', 'valencia'],
  mx: ['mexico-city', 'guadalajara', 'monterrey'],
  br: ['sao-paulo', 'rio', 'belo-horizonte'],
  fr: ['paris', 'lyon', 'nantes', 'bordeaux'],
  de: ['berlin', 'munich', 'hamburg', 'cologne'],
  gb: ['london', 'manchester', 'edinburgh'],
  us: ['san-francisco', 'new-york', 'seattle', 'austin', 'boston', 'chicago'],
  ca: ['toronto', 'vancouver', 'montreal'],
} as const satisfies Partial<Record<Country, readonly string[]>>
export type City = 'anywhere' | (typeof citiesOf)[keyof typeof citiesOf][number]
export const allCities: City[] = ['anywhere', ...Object.values(citiesOf).flat()]
/** What can be picked in a country. */
export const citiesIn = (home: Home): City[] => (home === 'other' ? [] : ['anywhere', ...(home in citiesOf ? citiesOf[home as keyof typeof citiesOf] : [])])
/** Reads saved cities. "india" was the name of "anywhere" when there was only one country. */
export const readCities = (saved: readonly unknown[]): City[] => allCities.filter((c) => saved.includes(c) || (c === 'anywhere' && saved.includes('india')))
/** Several countries can share a clock, so this is a first guess that people can change. */
export const countryOfZone = (zone: string): Country | null => countries.find((c) => countryZones[c].split(' ').includes(zone)) ?? null
