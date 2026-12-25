import { PUZZLE_BITS } from '@prologue/core'
import { serveNewsletter, type NewsletterService } from '@prologue/newsletter'
import { resend } from '@prologue/newsletter/resend'
import { brand } from '../../../brand.config.ts'
import { amount, optional, secretKey, setting } from '../settings.ts'
import { subscribersAt } from './subscribers.ts'

declare const Deno: { serve(handler: (request: Request) => Response | Promise<Response>): void }

function prepare(): NewsletterService {
  const url = setting('SUPABASE_URL')
  const secret = setting('NEWSLETTER_SECRET')
  const timerKey = setting('TIMER_KEY')
  if (secret.length < 32 || timerKey.length < 32) throw new Error('NEWSLETTER_SECRET and TIMER_KEY must have at least 32 characters.')
  const baseURL = optional('RESEND_BASE_URL')
  const site = new URL(setting('SITE_URL')).href
  return {
    secret, timerKey, webhookSecret: optional('RESEND_WEBHOOK_SECRET') ?? null, bits: PUZZLE_BITS, now: Date.now, log: (event) => console.warn(event),
    mailer: resend({ apiKey: setting('RESEND_API_KEY'), from: setting('MAIL_FROM'), ...(baseURL && { baseURL }) }),
    letterhead: { brand: brand.name, site: site.endsWith('/') ? site : `${site}/`, service: `${url}/functions/v1/newsletter`, postal: optional('MAIL_POSTAL_ADDRESS') ?? null },
    // 100 is what Resend's free plan sends in a day.
    subscribers: subscribersAt(url, secretKey(), { perVisitor: 5, dayLimit: amount('EMAILS_PER_DAY', 100) }),
  }
}

let service: NewsletterService | null = null
Deno.serve(async (request) => {
  try {
    service ??= prepare()
  } catch (error) {
    // These messages name a setting and hold no value.
    console.error(error instanceof Error ? error.message : 'Not set up')
    return new Response(null, { status: 503 })
  }
  return serveNewsletter(request, request.headers.get(optional('VISITOR_HEADER') ?? 'cf-connecting-ip') ?? 'unknown', service)
})
