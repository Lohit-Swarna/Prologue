import { voiceFile } from '@prologue/core'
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
const device: Speaker = {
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

/** Whether the site comes with questions recorded ahead of time. They are ordinary files of the site, so playing one tells nobody anything. */
export const hasRecordings = __RECORDINGS__
const folder = `${import.meta.env.BASE_URL}voice/`
let files = new Set<string>()
if (hasRecordings) {
  void fetch(`${folder}list.json`).then((r) => r.json()).then((list: { files: string[] }) => { files = new Set(list.files) }).catch(() => { /* The device's own voice is there. */ })
}
// One player for everything, because phones allow sound only from a player that a tap has started before.
const player = hasRecordings ? new Audio() : null

/** Plays the recording of a text. A text without one, such as a question an AI has worded, is read by the device. */
export const speaker: Speaker = {
  say(text, done) {
    speaker.stop()
    const file = voiceFile(text)
    if (!player || !files.has(file)) { device.say(text, done); return }
    player.src = `${folder}${file}.mp3`
    player.onended = done
    player.onerror = () => device.say(text, done)
    // A browser can refuse sound that nobody asked for. The button is still there.
    player.play().catch((e: unknown) => { if (e instanceof DOMException && e.name === 'NotAllowedError') done() })
  },
  stop() {
    device.stop()
    if (player) { player.onended = null; player.onerror = null; player.pause() }
  },
}

const subscribe = (listener: () => void) => {
  speech?.addEventListener?.('voiceschanged', listener)
  return () => speech?.removeEventListener?.('voiceschanged', listener)
}
/** Whether anything can read aloud here. The device's voices can take a moment to appear. */
export const useCanSpeak = (): boolean => useSyncExternalStore(subscribe, () => hasRecordings || localVoice() !== null)
