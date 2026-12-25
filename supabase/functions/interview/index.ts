import { PUZZLE_BITS, serve, type Service } from '@prologue/interviewer'
import { claude } from '@prologue/interviewer/anthropic'
import { elevenLabs } from '@prologue/interviewer/elevenlabs'
import { ledgerAt } from './ledger.ts'

declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (request: Request) => Response | Promise<Response>): void }

const setting = (name: string): string => {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`${name} is not set. See docs/self-hosting.md.`)
  return value
}
const amount = (name: string, usual: number): number => {
  const value = Number(Deno.env.get(name) ?? usual)
  if (!(value > 0)) throw new Error(`${name} must be a number above zero.`)
  return value
}
function secretKey(): string {
  const key = (JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>).default ?? Deno.env.get('SUPABASE_SECRET_KEY')
  if (!key) throw new Error('The project has no secret key.')
  return key
}
/** Each provider needs one line here and one adapter next to packages/interviewer/src/anthropic.ts. */
const providers: Record<string, () => Service['model']> = {
  anthropic: () => {
    const model = Deno.env.get('LLM_MODEL')
    const baseURL = Deno.env.get('LLM_BASE_URL')
    return claude({ apiKey: setting('ANTHROPIC_API_KEY'), ...(model && { model }), ...(baseURL && { baseURL }) })
  },
}

/** Without this key, speech becomes text only on visitors' own devices. */
function speechWriter(): Service['writer'] {
  const apiKey = Deno.env.get('ELEVENLABS_API_KEY')
  const baseURL = Deno.env.get('ELEVENLABS_BASE_URL')
  return apiKey ? elevenLabs({ apiKey, keepNothing: Deno.env.get('ELEVENLABS_ZERO_RETENTION') === 'true', ...(baseURL && { baseURL }) }) : null
}

function prepare(): Service {
  const provider = Deno.env.get('LLM_PROVIDER') ?? 'anthropic'
  const model = providers[provider]?.()
  if (!model) throw new Error(`LLM_PROVIDER is ${provider}, which has no adapter.`)
  const key = secretKey()
  return {
    model, writer: speechWriter(), bits: PUZZLE_BITS, origin: new URL(setting('SITE_ORIGIN')).origin, now: Date.now, log: (event) => console.warn(event),
    // Sessions are signed with a key only this function can have, so there is no further secret to make up.
    secret: `prologue sessions ${key}`,
    ledger: ledgerAt(setting('SUPABASE_URL'), key, { perVisitor: amount('INTERVIEWS_PER_DAY', 3), dayLimit: Math.round(amount('DAILY_LIMIT_USD', 2) * 1_000_000) }),
  }
}

let service: Service | null = null
Deno.serve(async (request) => {
  try {
    service ??= prepare()
  } catch (error) {
    // These messages name a setting and hold no value.
    console.error(error instanceof Error ? error.message : 'Not set up')
    return new Response(null, { status: 503 })
  }
  // Supabase sets this header itself, so a visitor cannot choose it. Without it, everyone shares one limit.
  return serve(request, request.headers.get(Deno.env.get('VISITOR_HEADER') ?? 'cf-connecting-ip') ?? 'unknown', service)
})
