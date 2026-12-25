import { useSyncExternalStore } from 'react'

/** Reads text aloud. */
export interface Speaker {
  say(text: string, done: () => void): void
  stop(): void
}

const speech = 'speechSynthesis' in window ? window.speechSynthesis : null
/** Only voices on the device itself. Some browsers also offer voices that send the text to their maker. */
function localVoice(): SpeechSynthesisVoice | null {
  const english = speech?.getVoices().filter((v) => v.localService && /^en\b/i.test(v.lang)) ?? []
  return english.find((v) => /IN$/i.test(v.lang)) ?? english.find((v) => v.default) ?? english[0] ?? null
}

export const speaker: Speaker = {
  say(text, done) {
    const voice = localVoice()
    if (!speech || !voice) { done(); return }
    speech.cancel()
    const words = new SpeechSynthesisUtterance(text)
    words.voice = voice
    words.lang = voice.lang
    words.onend = done
    words.onerror = done
    speech.speak(words)
  },
  stop() { speech?.cancel() },
}

const subscribe = (listener: () => void) => {
  speech?.addEventListener?.('voiceschanged', listener)
  return () => speech?.removeEventListener?.('voiceschanged', listener)
}
/** Whether this device can read aloud by itself. Voices can take a moment to appear. */
export const useCanSpeak = (): boolean => useSyncExternalStore(subscribe, () => localVoice() !== null)
