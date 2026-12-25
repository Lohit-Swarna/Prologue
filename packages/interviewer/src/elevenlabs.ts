import { SPEECH_RATE } from '@prologue/core'
import { z } from 'zod'
import type { SpeechWriter } from './writer.ts'

/** Millionths of a US dollar for a second of sound. https://elevenlabs.io/pricing/api said $0.20 an hour on 25 December 2026. */
const MICROS_A_SECOND = 200_000 / 3600
const reply = z.object({ text: z.string() })

/** `baseURL` can name one of their regions. `keepNothing` works only for their enterprise customers. */
export function elevenLabs({ apiKey, baseURL = 'https://api.elevenlabs.io', model = 'scribe_v3', keepNothing = false, fetch = globalThis.fetch }: { apiKey: string; baseURL?: string; model?: string; keepNothing?: boolean; fetch?: typeof globalThis.fetch }): SpeechWriter {
  return {
    most: (seconds) => Math.ceil(Math.ceil(seconds) * MICROS_A_SECOND),
    async write(sound, language) {
      const form = new FormData()
      form.set('model_id', model)
      form.set('file', new Blob([sound]), 'speech.pcm')
      form.set('file_format', `pcm_s16le_${SPEECH_RATE / 1000}`)
      form.set('language_code', language)
      // People mix English words for technology into every language.
      if (language !== 'en') form.append('secondary_language_codes', 'en')
      form.set('tag_audio_events', 'false')
      form.set('timestamps_granularity', 'none')
      const response = await fetch(`${baseURL}/v1/speech-to-text${keepNothing ? '?enable_logging=false' : ''}`, { method: 'POST', headers: { 'xi-api-key': apiKey }, body: form, signal: AbortSignal.timeout(20_000) })
      // Their message could repeat what was said, so only the number is kept.
      if (!response.ok) { await response.body?.cancel(); throw Object.assign(new Error('Speech to text failed'), { name: `ElevenLabs${response.status}` }) }
      return reply.parse(await response.json()).text
    },
  }
}
