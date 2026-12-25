import { cleanSpeech, cutAt, isSilent, loudness, SPEECH_RATE, type Language } from '@prologue/core'
import { useEffect, useEffectEvent, useSyncExternalStore } from 'react'
import { writeOnline } from './ai.ts'
import recorder from './recorder.worklet.js?url'
import { speechCache } from './speech-cache.ts'
import type { FromWorker, ToWorker } from './speech.worker.ts'

/** Turns sound into text. */
export interface Transcriber {
  /** Gives the text of up to 30 seconds of sound, and how long that took. */
  write(audio: Float32Array, language: Language): Promise<{ text: string; ms: number }>
  close(): void
}

export type VoiceProblem = 'denied' | 'missing' | 'lost' | 'model' | 'online'
export interface VoiceState {
  status: 'idle' | 'starting' | 'listening' | 'writing'
  /** How much of the model has arrived, from 0 to 1. Null when nothing is being fetched. */
  progress: number | null
  level: number
  problem: VoiceProblem | null
  /** Writing takes longer than speaking did. */
  slow: boolean
}

export const voiceSupported = __SPEECH_BYTES__ > 0 && !!navigator.mediaDevices?.getUserMedia && 'AudioWorkletNode' in window && 'WebAssembly' in window

/** Runs in the browser, so no sound leaves the device. */
function openWhisper(progress: (share: number | null) => void): Transcriber {
  const worker = new Worker(new URL('./speech.worker.ts', import.meta.url), { type: 'module' })
  let waiting: { resolve: (r: { text: string; ms: number }) => void; reject: (e: Error) => void } | null = null
  let broken: Error | null = null
  const fail = (message: string) => { broken = new Error(message); progress(null); waiting?.reject(broken); waiting = null }
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
    if (data.type === 'progress') progress(data.share)
    else if (data.type === 'ready') progress(null)
    else if (data.type === 'failed') fail(data.message)
    else { waiting?.resolve(data); waiting = null }
  }
  worker.onerror = (e) => fail(e.message || 'The worker did not start')
  const post = (message: ToWorker) => worker.postMessage(message)
  post({ type: 'load' })
  return {
    write: (audio, language) => new Promise((resolve, reject) => {
      if (broken) { reject(broken); return }
      waiting = { resolve, reject }
      post({ type: 'write', audio, language })
    }),
    close: () => { worker.terminate(); fail('Closed') },
  }
}

/** Sends the sound to ElevenLabs, only after someone chose that. */
const openOnline = (session: string): Transcriber => ({
  async write(audio, language) {
    const began = performance.now()
    return { text: await writeOnline(session, audio, language), ms: performance.now() - began }
  },
  close: () => undefined,
})

const start: VoiceState = { status: 'idle', progress: null, level: 0, problem: null, slow: false }
let state = start
const listeners = new Set<() => void>()
const set = (part: Partial<VoiceState>) => { state = { ...state, ...part }; listeners.forEach((l) => l()) }

type Hear = (text: string) => void
let transcriber: Transcriber | null = null
let microphone: { stop: () => void } | null = null
let heard = new Float32Array()
/** Sound not yet written down. It stays here until its words are safe, so a failure loses nothing. */
let queue: Float32Array[] = []
/** Words with nobody to take them yet, because the page is changing. */
let waitingWords: string[] = []
let listener: Hear | null = null
/** Goes up with every stop, so that a microphone that opens too late is closed at once. */
let stops = 0
let writing: Promise<void> | null = null
let spoken: Language = 'en'
/** The session for writing speech down online. Null means on this device. */
let online: string | null = null
const open = () => (transcriber ??= online ? openOnline(online) : openWhisper((progress) => set({ progress })))

async function writeAll(): Promise<void> {
  while (queue[0]) {
    const audio = queue[0]
    try {
      const { text, ms } = await open().write(audio, spoken)
      // The sound may have been dropped meanwhile.
      if (queue[0] !== audio) continue
      queue.shift()
      set({ slow: ms > (audio.length / SPEECH_RATE) * 1000 && audio.length > 3 * SPEECH_RATE })
      const words = cleanSpeech(text)
      if (words && listener) listener(words)
      else if (words) waitingWords.push(words)
    } catch {
      transcriber?.close()
      transcriber = null
      set({ problem: online ? 'online' : 'model' })
      return
    }
  }
}
function pump(): Promise<void> {
  writing ??= writeAll().finally(() => { writing = null; if (state.status === 'writing') set({ status: 'idle' }) })
  return writing
}
function keep(audio: Float32Array) {
  if (isSilent(audio)) return
  queue.push(audio)
  void pump()
}
function listen(block: Float32Array) {
  const all = new Float32Array(heard.length + block.length)
  all.set(heard)
  all.set(block, heard.length)
  heard = all
  set({ level: Math.min(1, loudness(block) * 8) })
  const cut = cutAt(heard)
  if (cut !== null) { keep(heard.slice(0, cut)); heard = heard.slice(cut) }
}

export const voice = {
  /** The language that will be spoken, and the session if it is to be written down online. */
  expect(language: Language, session: string | null = null): void {
    spoken = language
    if (online === session) return
    online = session
    transcriber?.close()
    transcriber = null
  },
  /** Starts listening. The model loads meanwhile, so nobody has to wait before they speak. */
  async start(): Promise<void> {
    if (state.status !== 'idle') return
    const mine = stops
    set({ status: 'starting', problem: null, level: 0 })
    const context = new AudioContext()
    const close = () => { if (context.state !== 'closed') context.close().catch(() => {}) }
    try {
      // The model was trained on noisy sound. A browser's noise filter removes parts of words, and it then hears less well.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true } })
      const stop = () => { for (const track of stream.getTracks()) track.stop(); close() }
      try {
        await context.audioWorklet.addModule(recorder)
        const node = new AudioWorkletNode(context, 'recorder', { numberOfOutputs: 0 })
        node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => { if (microphone) listen(data) }
        context.createMediaStreamSource(stream).connect(node)
        // Without a working sound device, Firefox never answers.
        await Promise.race([context.resume(), new Promise((_, reject) => { setTimeout(() => reject(new Error('No sound')), 5000) })])
      } catch (error) { stop(); throw error }
      if (stops !== mine) { stop(); return }
      // A microphone can be unplugged, or its permission taken back, at any moment.
      for (const track of stream.getTracks()) track.onended = () => { void voice.stop(); set({ problem: 'lost' }) }
      heard = new Float32Array()
      microphone = { stop }
      open()
      set({ status: 'listening' })
    } catch (error) {
      if (stops !== mine) return
      close()
      set({ status: 'idle', problem: error instanceof DOMException && error.name === 'NotAllowedError' ? 'denied' : 'missing' })
    }
  },
  /** Stops listening, and waits for the last words. Gives false if some could not be written down yet. */
  async stop(): Promise<boolean> {
    stops++
    if (state.status === 'starting') set({ status: 'idle' })
    if (microphone) {
      microphone.stop()
      microphone = null
      const last = heard
      heard = new Float32Array()
      set({ status: 'writing', level: 0 })
      keep(last)
    }
    await pump()
    return queue.length === 0
  },
  /** Tries again to write down what was already said. */
  async retry(): Promise<boolean> {
    set({ problem: null, status: state.status === 'idle' ? 'writing' : state.status })
    await pump()
    return queue.length === 0
  },
  /** Stops listening and forgets what was not written down yet. */
  drop(): void {
    stops++
    microphone?.stop()
    microphone = null
    heard = new Float32Array()
    queue = []
    waitingWords = []
    set({ status: 'idle', level: 0, problem: null })
  },
  /** Stops listening, and frees the memory the model uses once the last words are written down. */
  async release(): Promise<void> {
    if (await voice.stop() && !listener) { transcriber?.close(); transcriber = null; set(start) }
  },
}
/** Whoever is on the page takes the words, including any that came while the page was changing. */
export function useHearing(hear: Hear): void {
  const take = useEffectEvent(hear)
  useEffect(() => {
    const mine: Hear = (text) => take(text)
    listener = mine
    const words = waitingWords.join(' ')
    waitingWords = []
    if (words) mine(words)
    return () => { if (listener === mine) listener = null }
  }, [])
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const useVoice = (): VoiceState => useSyncExternalStore(subscribe, () => state)
export const modelIsHere = async (): Promise<boolean> => {
  try { return (await (await caches.open(speechCache)).keys()).some((r) => r.url.includes('decoder')) } catch { return false }
}
