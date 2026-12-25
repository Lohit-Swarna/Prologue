// Puts the speech model in public/speech, so the site serves it itself and nobody's browser has to
// ask another company for it. If its source refuses, the copy on the live site (SPEECH_MIRROR) is
// used, and then the source is asked once more. SPEECH_CACHE keeps the files between builds. Each
// file is checked against its recorded hash. Without the model the site is built without voice.
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const model = JSON.parse(readFileSync('speech-model.json', 'utf8'))
const cache = path.resolve(process.env.SPEECH_CACHE ?? '../../node_modules/.cache/speech')
const out = path.resolve('public/speech')
const mirror = process.env.SPEECH_MIRROR
const sources = [model.from, ...(mirror ? [`${mirror}speech/${model.name}/`] : []), model.from]
const good = (file, hash) => existsSync(file) && createHash('sha256').update(readFileSync(file)).digest('hex') === hash

rmSync(out, { recursive: true, force: true })
try {
  await Promise.all(Object.entries(model.files).map(async ([name, hash]) => {
    const file = path.join(cache, model.name, name)
    if (good(file, hash)) return
    let problem
    for (const [turn, source] of sources.entries()) {
      try {
        if (turn) await new Promise((done) => setTimeout(done, 5000 * turn))
        const response = await fetch(source + name, { signal: AbortSignal.timeout(60_000) })
        if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`)
        mkdirSync(path.dirname(file), { recursive: true })
        writeFileSync(file, new Uint8Array(await response.arrayBuffer()))
        if (good(file, hash)) return
        throw new Error(`${name} is not the file that was checked`)
      } catch (error) { problem = error }
    }
    throw problem
  }))
  for (const name of Object.keys(model.files)) {
    const to = path.join(out, model.name, name)
    mkdirSync(path.dirname(to), { recursive: true })
    copyFileSync(path.join(cache, model.name, name), to)
  }
  writeFileSync(path.join(out, model.name, 'NOTICE.txt'), `${model.credit}\nLicence: ${model.license}, https://www.apache.org/licenses/LICENSE-2.0\nFrom: ${model.from}\n`)
  console.log(`Speech model ${model.name} is in the site`)
} catch (error) {
  rmSync(out, { recursive: true, force: true })
  console.warn(`::warning::Built without voice. ${error instanceof Error ? error.message : error}`)
}
