import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import type { Ask, LanguageModel, Reply } from './model.ts'

export const DEFAULT_MODEL = 'claude-opus-5-6'
/** US dollars for a million tokens, in and out, which is also millionths of a dollar for one token. */
const prices: Record<string, [number, number]> = {
  'claude-opus-5-6': [4, 20], 'claude-opus-5-5': [4, 20], 'claude-opus-4-8': [5, 25],
  'claude-sonnet-5-6': [2, 10], 'claude-sonnet-5-5': [2, 10], 'claude-sonnet-5': [2, 10], 'claude-haiku-5-5': [0.1, 0.5],
}
/** Another model may answer when the first declines, so the dearest price is the safe guess for one not listed. */
const dearest: [number, number] = [5, 25]

export function claude({ apiKey, model = DEFAULT_MODEL, retries = 0, baseURL, fetch }: { apiKey: string; model?: string; baseURL?: string; retries?: number; fetch?: typeof globalThis.fetch }): LanguageModel {
  if (!prices[model]) throw new Error(`No price is known for the model ${model}. Add it to packages/interviewer/src/anthropic.ts, or the spending limit cannot work.`)
  const client = new Anthropic({ apiKey, maxRetries: retries, ...(baseURL && { baseURL }), ...(fetch && { fetch }) })
  // Claude Haiku has no server-side stand-in for a declined request.
  const standIn = model.startsWith('claude-haiku') ? {} : { betas: ['server-side-fallback-2026-07-01' as const], fallbacks: 'default' as const }
  return {
    // A token is rarely shorter than two characters, also in Hindi written in Devanagari.
    most: ({ system, input, maxTokens }) => Math.ceil(((system.length + input.length) / 2) * dearest[0] + maxTokens * dearest[1]),
    async ask<T>({ system, input, shape, effort, maxTokens, timeoutMs }: Ask<T>): Promise<Reply<T>> {
      const response = await client.beta.messages.create({
        model, max_tokens: maxTokens, system, messages: [{ role: 'user', content: input }],
        output_config: { effort, format: betaZodOutputFormat(shape) }, ...standIn,
      }, { timeout: timeoutMs })
      const { input_tokens, output_tokens, cache_creation_input_tokens, cache_read_input_tokens } = response.usage
      const [priceIn, priceOut] = prices[response.model] ?? dearest
      const micros = Math.ceil((input_tokens + (cache_creation_input_tokens ?? 0) * 1.25 + (cache_read_input_tokens ?? 0)) * priceIn + output_tokens * priceOut)
      if (response.stop_reason !== 'end_turn') return { value: null, micros }
      const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
      try {
        const read = shape.safeParse(JSON.parse(text))
        return { value: read.success ? read.data : null, micros }
      } catch {
        return { value: null, micros }
      }
    },
  }
}
