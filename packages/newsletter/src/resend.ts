import type { Mailer } from './types.ts'

/**
 * Sends with Resend. It remembers a key for 24 hours: the same email is not sent again, and another
 * email under the same key is refused, which here means that the first one went out.
 * https://resend.com/docs/dashboard/emails/idempotency-keys
 */
export function resend({ apiKey, from, baseURL = 'https://api.resend.com', fetch = globalThis.fetch }: { apiKey: string; from: string; baseURL?: string; fetch?: typeof globalThis.fetch }): Mailer {
  return {
    async send({ to, subject, text, html, headers, key }) {
      const response = await fetch(`${baseURL}/emails`, {
        method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json', 'idempotency-key': key },
        body: JSON.stringify({ from, to: [to], subject, text, html, ...(headers && { headers }) }), signal: AbortSignal.timeout(15_000),
      })
      const answer = (await response.json().catch(() => ({}))) as { name?: string }
      if (response.ok || answer.name === 'invalid_idempotent_request') return
      // The answer could repeat the address, so only the number is kept.
      throw Object.assign(new Error('Email not sent'), { name: `Resend${response.status}` })
    },
  }
}

const MAX_AGE = 5 * 60
const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
/** Reads a message Resend signed (https://www.standardwebhooks.com), or gives null. */
export async function readWebhook(request: Request, body: string, secret: string, now: number): Promise<{ type: string; to: string[]; permanent: boolean } | null> {
  const [id, time, signatures] = ['id', 'timestamp', 'signature'].map((n) => request.headers.get(`svix-${n}`) ?? '')
  if (!id || !signatures || !(Math.abs(now / 1000 - Number(time)) < MAX_AGE)) return null
  try {
    const key = await crypto.subtle.importKey('raw', fromBase64(secret.replace(/^whsec_/, '')), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'])
    const signed = new TextEncoder().encode(`${id}.${time}.${body}`)
    const good = await Promise.all(signatures.split(' ').map((s) => s.startsWith('v1,') && crypto.subtle.verify('HMAC', key, fromBase64(s.slice(3)), signed)))
    if (!good.includes(true)) return null
    const event = JSON.parse(body) as { type?: unknown; data?: { to?: unknown; bounce?: { type?: unknown } } }
    const to = Array.isArray(event.data?.to) ? event.data.to.filter((a): a is string => typeof a === 'string') : []
    return { type: String(event.type), to, permanent: event.data?.bounce?.type === 'Permanent' }
  } catch {
    return null
  }
}
