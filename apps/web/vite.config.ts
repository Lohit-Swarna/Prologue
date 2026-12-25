import { existsSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import model from './speech-model.json' with { type: 'json' }
import { brand } from '../../brand.config.ts'

const environment = process.env.DEPLOY_ENV ?? 'local'
const base = process.env.BASE_PATH ?? '/'

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

// What a browser fetches for voice: the model, and about 4 MB for the program that runs it.
const speech = path.resolve('public/speech')
const speechBytes = existsSync(speech)
  ? 4e6 + readdirSync(speech, { recursive: true, encoding: 'utf8' }).reduce((sum, f) => { const s = statSync(path.join(speech, f)); return sum + (s.isFile() ? s.size : 0) }, 0)
  : 0

export default defineConfig({
  base,
  define: { __ONLINE_VOICE__: process.env.ONLINE_VOICE === 'true', __RECORDINGS__: existsSync('public/voice/list.json'), __INTERVIEW_URL__: JSON.stringify(process.env.INTERVIEW_URL ?? ''), __DEPLOY_ENV__: JSON.stringify(environment), __SPEECH_BYTES__: speechBytes, __SPEECH_PATH__: JSON.stringify(process.env.SPEECH_PATH ?? `${base}speech/`), __SPEECH_MODEL__: JSON.stringify(model.name) },
  worker: { format: 'es' },
  // The speech library asks for a build with graphics support. This one is half the size, and all the model needs.
  resolve: { alias: { 'onnxruntime-web/webgpu': 'onnxruntime-web/wasm' } },
  // Inlined fonts would need `data:` in the content security policy.
  build: { assetsInlineLimit: 0 },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'brand-html',
      transformIndexHtml: (html) =>
        html
          .replaceAll('%BRAND%', escape(brand.name))
          .replaceAll('%THEME_KEY%', `${brand.slug}:${environment}:theme`)
          .replaceAll('%BASE%', base),
    },
  ],
})
