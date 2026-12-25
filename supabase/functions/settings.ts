declare const Deno: { env: { get(name: string): string | undefined } }

export const optional = (name: string): string | undefined => Deno.env.get(name) || undefined
export const setting = (name: string): string => {
  const value = optional(name)
  if (!value) throw new Error(`${name} is not set. See docs/self-hosting.md.`)
  return value
}
export const amount = (name: string, usual: number): number => {
  const value = Number(optional(name) ?? usual)
  if (!(value > 0)) throw new Error(`${name} must be a number above zero.`)
  return value
}
export function secretKey(): string {
  const key = (JSON.parse(optional('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>).default ?? optional('SUPABASE_SECRET_KEY')
  if (!key) throw new Error('The project has no secret key.')
  return key
}
/** Calls a function of the database by name, with the secret key. */
export const database = (url: string, key: string) => async (name: string, body: object): Promise<unknown> => {
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST', headers: { apikey: key, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) { await response.body?.cancel(); throw new Error(`Database ${response.status}`) }
  return response.status === 204 ? null : response.json()
}
