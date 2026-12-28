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
  define: { __EXTRAS__: process.env.EXTRAS === 'true', __GOOGLE_CLIENT_ID__: JSON.stringify(process.env.GOOGLE_CLIENT_ID ?? ''), __MICROSOFT_CLIENT_ID__: JSON.stringify(process.env.MICROSOFT_CLIENT_ID ?? ''), __NEWSLETTER_URL__: JSON.stringify(process.env.NEWSLETTER_URL ?? ''), __ONLINE_VOICE__: process.env.ONLINE_VOICE === 'true', __RECORDINGS__: existsSync('public/voice/list.json'), __INTERVIEW_URL__: JSON.stringify(process.env.INTERVIEW_URL ?? ''), __DEPLOY_ENV__: JSON.stringify(environment), __SPEECH_BYTES__: speechBytes, __SPEECH_PATH__: JSON.stringify(process.env.SPEECH_PATH ?? `${base}speech/`), __SPEECH_MODEL__: JSON.stringify(model.name) },
  worker: { format: 'es' },
  // The speech library asks for a build with graphics support. This one is half the size, and all the model needs.
  resolve: { alias: { 'onnxruntime-web/webgpu': 'onnxruntime-web/wasm' } },
  // Inlined fonts would need `data:` in the content security policy.
  // What the first page needs stays in one shared file. Split into a dozen, it compresses worse.
  build: { assetsInlineLimit: 0, rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'shared', test: /node_modules\/(react|react-dom|react-router|scheduler|i18next|react-i18next)\/|apps\/web\/src\/(icons|tracker|tracked|stored|storage|speech-cache|jobs-data|profile|JobCard|when|routes|i18n|locales|with-texts|country|UploadResume|Landing|Search|Fit|App|Root|LoadGuard|pages\/(?:Home|Jobs|Privacy|Missing))\.tsx?$|packages\/core\/src\/(matching|languages|filters|countries|job-kinds|setup|storage-key)\.ts$|packages\/skills\/src\/(names|taxonomy)\.ts$/ }] } } } },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'brand-html',
      transformIndexHtml: (html) =>
        html
          .replaceAll('%BRAND%', escape(brand.name))
          .replaceAll('%THEME_KEY%', `${brand.slug}:${environment}:theme`)
          .replaceAll('%COUNTRY_KEY%', `${brand.slug}:${environment}:country`)
          .replaceAll('%KNOWN_KEY%', `${brand.slug}:${environment}:known`)
          .replaceAll('%BASE%', base),
    },
  ],
})
