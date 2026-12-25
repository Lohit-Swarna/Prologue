import { PUZZLE_BITS } from '@prologue/core'
import { serve, type Service } from '@prologue/interviewer'
import { claude } from '@prologue/interviewer/anthropic'
import { elevenLabs } from '@prologue/interviewer/elevenlabs'
import { amount, optional, secretKey, setting } from '../settings.ts'
import { ledgerAt } from './ledger.ts'

declare const Deno: { serve(handler: (request: Request) => Response | Promise<Response>): void }

/** Each provider needs one line here and one adapter next to packages/interviewer/src/anthropic.ts. */
const providers: Record<string, () => Service['model']> = {
  anthropic: () => {
    const model = optional('LLM_MODEL')
    const baseURL = optional('LLM_BASE_URL')
    return claude({ apiKey: setting('ANTHROPIC_API_KEY'), ...(model && { model }), ...(baseURL && { baseURL }) })
  },
}

/** Without this key, speech becomes text only on visitors' own devices. */
function speechWriter(): Service['writer'] {
  const apiKey = optional('ELEVENLABS_API_KEY')
  const baseURL = optional('ELEVENLABS_BASE_URL')
  return apiKey ? elevenLabs({ apiKey, keepNothing: optional('ELEVENLABS_ZERO_RETENTION') === 'true', ...(baseURL && { baseURL }) }) : null
}

function prepare(): Service {
  const provider = optional('LLM_PROVIDER') ?? 'anthropic'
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
  // Supabase should set this header itself, so that a visitor cannot choose it. Check that on a real project:
  // docs/decisions/0010-security-review.md. Without the header, everyone shares one limit.
  return serve(request, request.headers.get(optional('VISITOR_HEADER') ?? 'cf-connecting-ip') ?? 'unknown', service)
})
