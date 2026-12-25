/** Signed notes a service gives out and gets back. Anyone can read them, and only the service can make them. */
const base64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
const fromBase64 = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
const encode = (s: string) => new TextEncoder().encode(s)
const keyFor = (secret: string) => crypto.subtle.importKey('raw', encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])

/** A value that cannot be turned back into the text, and that nobody can make without the secret. */
export const keyedHash = async (secret: string, text: string): Promise<string> =>
  base64(new Uint8Array(await crypto.subtle.sign('HMAC', await keyFor(secret), encode(text))))

export async function seal<T extends { kind: string; until: number }>(secret: string, content: T): Promise<string> {
  const body = base64(encode(JSON.stringify(content)))
  return `${body}.${await keyedHash(secret, body)}`
}
interface Shape<T> { safeParse(value: unknown): { success: true; data: T } | { success: false } }
/** Reads something this service signed, unless it was changed or is too old. */
export async function unseal<T extends { until: number }>(secret: string, shape: Shape<T>, sealed: string, now: number): Promise<T | null> {
  try {
    const [body = '', signature = ''] = sealed.split('.')
    if (!(await crypto.subtle.verify('HMAC', await keyFor(secret), fromBase64(signature), encode(body)))) return null
    const read = shape.safeParse(JSON.parse(new TextDecoder().decode(fromBase64(body))))
    return read.success && read.data.until > now ? read.data : null
  } catch {
    return null
  }
}
/** Tells visitors apart for one day without keeping their address. The next day the same address gives another value. */
export const visitorId = async (secret: string, address: string, now: number): Promise<string> =>
  (await keyedHash(secret, `visitor ${new Date(now).toISOString().slice(0, 10)} ${address}`)).slice(0, 22)
