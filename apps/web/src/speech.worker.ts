import type { Language } from '@prologue/core'
import { env, pipeline, type AutomaticSpeechRecognitionPipeline } from '@huggingface/transformers'
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import mjs from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url'
import { speechCache } from './speech-cache.ts'

export type ToWorker = { type: 'load' } | { type: 'write'; audio: Float32Array; language: Language }
export type FromWorker = { type: 'progress'; share: number } | { type: 'ready' } | { type: 'text'; text: string; ms: number } | { type: 'failed'; message: string }
const tell = (message: FromWorker) => postMessage(message)

// Everything comes from this site. Nothing is asked of the model's or the library's makers.
env.allowRemoteModels = false
env.allowLocalModels = true
// A path, not a full address: given an address, the library takes local files to be missing.
env.localModelPath = __SPEECH_PATH__
env.cacheKey = speechCache
env.useWasmCache = false
// The library first asks for each file only to see that it exists, and again to read it. The body is
// fetched when it is read, so that nothing is downloaded twice.
env.fetch = async (url, init) => {
  const head = await fetch(url, { ...init, method: 'HEAD' })
  if (!head.ok) return head
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (!reader) {
        const response = await fetch(url, init)
        if (!response.ok || !response.body) throw new Error(`${response.status} for ${response.url}`)
        reader = response.body.getReader()
      }
      const { done, value } = await reader.read()
      if (done) controller.close()
      else controller.enqueue(value)
    },
    cancel: (reason) => reader?.cancel(reason),
  }, { highWaterMark: 0 })
  const headers = new Headers(head.headers)
  // A compressed file is longer once it is unpacked.
  if (headers.has('content-encoding')) headers.delete('content-length')
  return new Response(body, { headers })
}
if (env.backends.onnx.wasm) env.backends.onnx.wasm.wasmPaths = { wasm: new URL(wasm, location.origin).href, mjs: new URL(mjs, location.origin).href }

let model: Promise<AutomaticSpeechRecognitionPipeline> | null = null
function load() {
  const loaded = new Map<string, number>()
  model ??= pipeline('automatic-speech-recognition', __SPEECH_MODEL__, {
    dtype: 'q8', device: 'wasm',
    progress_callback: (p) => {
      if (p.status !== 'progress') return
      loaded.set(p.file, p.loaded)
      tell({ type: 'progress', share: Math.min(1, [...loaded.values()].reduce((a, b) => a + b, 0) / __SPEECH_BYTES__) })
    },
  })
  return model
}

addEventListener('message', ({ data }: MessageEvent<ToWorker>) => {
  void (async () => {
    try {
      const write = await load()
      if (data.type === 'load') { tell({ type: 'ready' }); return }
      const start = performance.now()
      const result = await write(data.audio, { language: data.language, task: 'transcribe' })
      tell({ type: 'text', text: [result].flat().map((r) => r.text).join(' '), ms: performance.now() - start })
    } catch (error) {
      tell({ type: 'failed', message: error instanceof Error ? error.message : 'Unknown error' })
    }
  })()
})
