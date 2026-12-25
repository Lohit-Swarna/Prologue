// Builds the single Pages artifact: production at the root, staging in staging/.
// SITE_URL is the public address. Pages paths are case-sensitive, so it must match the repository name.
// PROD_DIR and STAGING_DIR may point at two checkouts. Both default to this one.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, rmSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const base = new URL(process.env.SITE_URL ?? 'http://localhost/prologue/').pathname
const out = path.resolve(process.env.SITE_OUT ?? path.join(root, 'site'))

rmSync(out, { recursive: true, force: true })
for (const [environment, dir, sub] of [
  ['production', process.env.PROD_DIR ?? root, ''],
  ['staging', process.env.STAGING_DIR ?? root, 'staging/'],
]) {
  execFileSync('pnpm', ['build'], {
    cwd: dir, stdio: 'inherit', env: { ...process.env, DEPLOY_ENV: environment, BASE_PATH: base + sub, SPEECH_PATH: `${base}speech/` },
  })
  cpSync(path.join(dir, 'apps/web/dist'), path.join(out, sub), { recursive: true })
  // The speech model is large, so both sites share one folder. Each version has its own name in it.
  const speech = path.join(out, sub, 'speech')
  if (sub && existsSync(speech)) {
    cpSync(speech, path.join(out, 'speech'), { recursive: true })
    rmSync(speech, { recursive: true })
  }
}
