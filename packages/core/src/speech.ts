/** Speech is handled at the rate the speech model expects. */
export const SPEECH_RATE = 16_000
const FRAME = SPEECH_RATE / 50
/** The model reads at most 30 seconds at once. After 10, a short silence is a good place to cut. */
const LONGEST = 28 * SPEECH_RATE
const LONG_ENOUGH = 10 * SPEECH_RATE
const SILENCE = 20
/** Below this, a stretch of sound is taken as silence. The model invents words when it hears none. */
const QUIET = 0.006

export function loudness(samples: Float32Array): number {
  let sum = 0
  for (const s of samples) sum += s * s
  return samples.length ? Math.sqrt(sum / samples.length) : 0
}
export const isSilent = (samples: Float32Array): boolean => {
  for (let i = 0; i + FRAME <= samples.length; i += FRAME) if (loudness(samples.subarray(i, i + FRAME)) > QUIET) return false
  return true
}

/** Where to cut a recording that is still growing, or null to wait for more. */
export function cutAt(samples: Float32Array): number | null {
  let quiet = 0
  for (let i = LONG_ENOUGH; i + FRAME <= Math.min(samples.length, LONGEST); i += FRAME) {
    quiet = loudness(samples.subarray(i, i + FRAME)) > QUIET ? 0 : quiet + 1
    if (quiet >= SILENCE) return i + FRAME
  }
  return samples.length >= LONGEST ? LONGEST : null
}

/** Removes the marks a speech model adds for sounds, and words it repeats when it is lost. */
export function cleanSpeech(text: string): string {
  const plain = text.replace(/\[[^\]]*\]|\([^)]*\)|♪/g, ' ').replace(/\s+/g, ' ').trim()
  return plain.replace(/\b(\S+(?: \S+){0,7}?)(?:[ ,.]+\1\b){3,}/gi, '$1')
}
/** Adds spoken words after what is already written. */
export function joinSpeech(before: string, spoken: string): string {
  if (!spoken) return before
  return before && !/\s$/.test(before) ? `${before} ${spoken}` : before + spoken
}

/** Sound as 16-bit numbers, which is half the size and enough for speech. */
export function toPcm(samples: Float32Array): Uint8Array<ArrayBuffer> {
  const out = new DataView(new ArrayBuffer(samples.length * 2))
  samples.forEach((s, i) => { out.setInt16(i * 2, Math.round(Math.max(-1, Math.min(1, s)) * 32767), true) })
  return new Uint8Array(out.buffer)
}

/** The file with the recorded voice for a text. A changed text gets another name, so an old recording is never played for it. */
export function voiceFile(text: string): string {
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 2654435761)
    b = Math.imul(b ^ text.charCodeAt(i), 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0')
}
