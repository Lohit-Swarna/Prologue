import type { Language } from '@prologue/core'

/** Turns speech into text. Each provider is one file that makes one of these. */
export interface SpeechWriter {
  /** The most a recording of this many seconds can cost, in millionths of a US dollar. */
  most(seconds: number): number
  /** `sound` is 16-bit PCM, one channel, 16,000 samples a second. */
  write(sound: Uint8Array<ArrayBuffer>, language: Language): Promise<string>
}
