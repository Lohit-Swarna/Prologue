const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', bull: '•', hellip: '…' }

export function decodeEntities(s: string): string {
  return s.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(\w+));/gi, (whole, dec, hex, name) => {
    if (name) return entities[String(name).toLowerCase()] ?? whole
    const code = dec ? Number(dec) : parseInt(hex, 16)
    return code > 31 && code < 0x110000 && !(code >= 0xd800 && code < 0xe000) ? String.fromCodePoint(code) : ' '
  })
}

/** Plain text from HTML. Tags are removed, not cleaned, so no markup from a source is ever published. */
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<(script|style|iframe|svg)\b[\s\S]*?<\/\1\s*>/gi, ' ')
      .replace(/<\/?(?:p|div|li|ul|ol|h\d|br|tr|section)\b[^>]*>/gi, '\n')
      .replace(/<[^>]*>/g, ''),
  )
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n[ \n]*/g, '\n')
    .trim()
}

const EXTRACT = 320
const useful = /^(?:about (?:the|this) (?:role|job|position|opportunity)|the (?:role|opportunity|job)|role overview|job (?:summary|description)|(?:what|how) you(?:['’]ll| will)[^\n]{0,40}|(?:key |your )?responsibilities|overview|position summary)\s*:?\s*\n/im

/** A short extract, from the part about the job where one can be found. */
export function extractFrom(text: string): string {
  const start = useful.exec(text)
  const body = (start ? text.slice(start.index + start[0].length) : text).replace(/\s*\n\s*/g, ' ').trim()
  if (body.length <= EXTRACT) return body
  const cut = body.slice(0, EXTRACT)
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), EXTRACT - 40)).replace(/[\s,;:.–-]+$/, '') + '…'
}
