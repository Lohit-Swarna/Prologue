// Records the interview questions with ElevenLabs, so that the site can read them aloud from its own files.
//   pnpm record --dry      says how much there is to record, and spends nothing
//   pnpm record            the main questions and the follow-ups
//   pnpm record --skills   also every question about every skill, which is about fifteen times as much
// Needs ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID. Only what is missing or has changed is recorded.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { voiceFile } from '../packages/core/src/index.ts'
import { spokenTexts } from '../packages/role-packs/src/index.ts'
import { skills } from '../packages/skills/src/names.ts'

const folder = path.resolve(import.meta.dirname, '../apps/web/public/voice')
const listFile = path.join(folder, 'list.json')
const { ELEVENLABS_API_KEY: key, ELEVENLABS_VOICE_ID: voice, ELEVENLABS_MODEL: model = 'eleven_v4', ELEVENLABS_BASE_URL: base = 'https://api.elevenlabs.io' } = process.env
const names = process.argv.includes('--skills') ? skills.map((s) => s.name) : []
const wanted = new Map(spokenTexts(names).map((text) => [voiceFile(text), text]))
const before = existsSync(listFile) ? JSON.parse(readFileSync(listFile, 'utf8')) : null
// One interview should have one voice, so another voice or model means recording everything again.
const same = before && (!voice || (before.voice === voice && before.model === model))
const known = new Set(spokenTexts(skills.map((s) => s.name)).map(voiceFile))
const kept = same ? before.files.filter((f) => known.has(f) && existsSync(path.join(folder, `${f}.mp3`))) : []
const missing = [...wanted].filter(([file]) => !kept.includes(file))
const letters = missing.reduce((sum, [, text]) => sum + text.length, 0)
console.log(`${missing.length} to record, ${letters} characters, ${kept.length} already here.`)
if (process.argv.includes('--dry')) process.exit()
if (!key || !voice) { console.error('Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID first.'); process.exit(1) }

mkdirSync(folder, { recursive: true })
const done = [...kept]
// The list is written after every recording, so a run that stops half-way loses nothing.
const save = () => writeFileSync(listFile, `${JSON.stringify({ voice, model, files: done.toSorted() })}\n`)
async function record([file, text]) {
  const response = await fetch(`${base}/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_22050_32`, {
    method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ text, model_id: model, language_code: 'en' }), signal: AbortSignal.timeout(60_000),
  })
  if (!response.ok) throw new Error(`ElevenLabs said ${response.status}: ${(await response.text()).slice(0, 300)}`)
  const sound = Buffer.from(await response.arrayBuffer())
  if (sound.length < 2000) throw new Error(`The recording of "${text}" is empty`)
  writeFileSync(path.join(folder, `${file}.part`), sound)
  renameSync(path.join(folder, `${file}.part`), path.join(folder, `${file}.mp3`))
  done.push(file)
  save()
}
const queue = [...missing]
const work = async () => { for (let next = queue.shift(); next; next = queue.shift()) await record(next) }
try {
  await Promise.all([work(), work(), work()])
} catch (error) {
  queue.length = 0
  console.error(error.message)
  process.exitCode = 1
}
if (!process.exitCode) for (const f of readdirSync(folder)) if (f !== 'list.json' && !done.includes(f.replace(/\.\w+$/, ''))) rmSync(path.join(folder, f))
console.log(`${done.length} recordings in ${path.relative(process.cwd(), folder)}.`)
