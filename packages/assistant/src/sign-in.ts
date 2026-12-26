export type MailName = 'gmail' | 'outlook'
export interface SignIn { url: string; state: string; verifier: string }
export interface Pass { token: string; until: number }

const base64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
const random = () => base64(crypto.getRandomValues(new Uint8Array(32)))
const GRAPH = 'https://graph.microsoft.com/Mail.Read'
const microsoft = 'https://login.microsoftonline.com/common/oauth2/v2.0'

/**
 * Where to send someone to sign in, asking only to read mail. The client id is public. Google gives a page without
 * a server its token at once, and Microsoft gives a code that only this page can exchange.
 */
export async function startSignIn(name: MailName, clientId: string, redirect: string): Promise<SignIn> {
  const state = random()
  const verifier = random()
  const challenge = base64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))))
  const query = name === 'gmail'
    ? { client_id: clientId, redirect_uri: redirect, response_type: 'token', scope: 'https://www.googleapis.com/auth/gmail.readonly', state, prompt: 'select_account' }
    : { client_id: clientId, redirect_uri: redirect, response_type: 'code', response_mode: 'fragment', scope: GRAPH, state, prompt: 'select_account', code_challenge: challenge, code_challenge_method: 'S256' }
  return { url: `${name === 'gmail' ? 'https://accounts.google.com/o/oauth2/v2/auth' : `${microsoft}/authorize`}?${new URLSearchParams(query)}`, state, verifier }
}
const pass = (token: unknown, seconds: unknown, now: number): Pass | null => (typeof token === 'string' && token ? { token, until: now + (Number(seconds) || 3600) * 1000 } : null)

/** Reads what came back. Null when it was refused, or belongs to another sign-in. */
export async function finishSignIn(name: MailName, { state, verifier }: SignIn, answer: string, clientId: string, redirect: string, now: number, fetch: typeof globalThis.fetch = globalThis.fetch): Promise<Pass | null> {
  const values = new URLSearchParams(answer.replace(/^[#?]/, ''))
  if (values.get('state') !== state) return null
  if (name === 'gmail') return pass(values.get('access_token'), values.get('expires_in'), now)
  const code = values.get('code')
  if (!code) return null
  const response = await fetch(`${microsoft}/token`, { method: 'POST', body: new URLSearchParams({ client_id: clientId, grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier, scope: GRAPH }) })
  if (!response.ok) return null
  const { access_token, expires_in } = (await response.json()) as { access_token?: unknown; expires_in?: unknown }
  return pass(access_token, expires_in, now)
}
