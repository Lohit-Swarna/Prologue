export interface MailLine { id: string; from: string; subject: string; date: string; preview: string }
export interface Letter extends MailLine { text: string }
export interface Mailbox { name: 'gmail' | 'outlook'; search(words: string): Promise<MailLine[]>; read(id: string): Promise<Letter> }
/** Thrown when the sign-in has run out, which it does after about an hour. */
export class SignedOut extends Error {}

const MOST = 10
const MAX_TEXT = 8000
async function get(url: string, token: string, fetch: typeof globalThis.fetch, headers: Record<string, string> = {}): Promise<unknown> {
  const response = await fetch(url, { headers: { authorization: `Bearer ${token}`, ...headers } })
  if (response.status === 401) throw new SignedOut()
  if (!response.ok) throw new Error(`Mail ${response.status}`)
  return response.json()
}
const tidy = (s: string) => s.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').trim().slice(0, MAX_TEXT)
/** For letters without a plain version. The result is only ever used as text. */
const fromHtml = (html: string) => html.replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, '').replace(/<(br|\/p|\/div|\/tr|\/li)[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')

interface Part { mimeType?: string; body?: { data?: string }; parts?: Part[]; headers?: { name: string; value: string }[] }
interface GmailMessage { id: string; snippet?: string; internalDate?: string; payload?: Part }
const decode = (data: string) => new TextDecoder().decode(Uint8Array.from(atob(data.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)))
function part(p: Part | undefined, type: string): string | null {
  if (!p) return null
  if (p.mimeType === type && p.body?.data) return decode(p.body.data)
  for (const inner of p.parts ?? []) { const found = part(inner, type); if (found !== null) return found }
  return null
}
const gmailLine = (m: GmailMessage): MailLine => {
  const header = (name: string) => m.payload?.headers?.find((h) => h.name.toLowerCase() === name)?.value ?? ''
  return { id: m.id, from: header('from'), subject: header('subject'), date: m.internalDate ? new Date(Number(m.internalDate)).toISOString() : '', preview: m.snippet ?? '' }
}
/** Reads with the "gmail.readonly" permission. It cannot send, change or delete. */
export function gmail(token: string, fetch: typeof globalThis.fetch = globalThis.fetch): Mailbox {
  const base = 'https://gmail.googleapis.com/gmail/v1/users/me/messages'
  return {
    name: 'gmail',
    async search(words) {
      const { messages = [] } = (await get(`${base}?maxResults=${MOST}&q=${encodeURIComponent(words)}`, token, fetch)) as { messages?: { id: string }[] }
      const parts = ['From', 'Subject'].map((h) => `&metadataHeaders=${h}`).join('')
      return Promise.all(messages.map(async ({ id }) => gmailLine((await get(`${base}/${encodeURIComponent(id)}?format=metadata${parts}`, token, fetch)) as GmailMessage)))
    },
    async read(id) {
      const message = (await get(`${base}/${encodeURIComponent(id)}?format=full`, token, fetch)) as GmailMessage
      return { ...gmailLine(message), text: tidy(part(message.payload, 'text/plain') ?? fromHtml(part(message.payload, 'text/html') ?? '')) }
    },
  }
}

interface GraphMessage { id: string; subject?: string; bodyPreview?: string; receivedDateTime?: string; from?: { emailAddress?: { name?: string; address?: string } }; body?: { content?: string } }
const graphLine = (m: GraphMessage): MailLine => ({ id: m.id, from: [m.from?.emailAddress?.name, m.from?.emailAddress?.address].filter(Boolean).join(' '), subject: m.subject ?? '', date: m.receivedDateTime ?? '', preview: (m.bodyPreview ?? '').slice(0, 200) })
/** Reads with the "Mail.Read" permission. It cannot send, change or delete. */
export function outlook(token: string, fetch: typeof globalThis.fetch = globalThis.fetch): Mailbox {
  const base = 'https://graph.microsoft.com/v1.0/me/messages'
  const fields = '$select=id,subject,bodyPreview,receivedDateTime,from'
  return {
    name: 'outlook',
    async search(words) {
      const { value = [] } = (await get(`${base}?$search=${encodeURIComponent(`"${words.replace(/["\\]/g, ' ')}"`)}&$top=${MOST}&${fields}`, token, fetch)) as { value?: GraphMessage[] }
      return value.map(graphLine)
    },
    async read(id) {
      const message = (await get(`${base}/${encodeURIComponent(id)}?${fields},body`, token, fetch, { prefer: 'outlook.body-content-type="text"' })) as GraphMessage
      return { ...graphLine(message), text: tidy(message.body?.content ?? '') }
    },
  }
}
