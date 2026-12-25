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
// INTERVIEW_URL turns the AI interviewer on. STAGING_INTERVIEW_URL gives staging another one.
// NEWSLETTER_URL and STAGING_NEWSLETTER_URL do the same for jobs by email.
const { INTERVIEW_URL = '', STAGING_INTERVIEW_URL = INTERVIEW_URL, NEWSLETTER_URL = '', STAGING_NEWSLETTER_URL = NEWSLETTER_URL } = process.env
for (const [environment, dir, sub, interviewUrl, newsletterUrl] of [
  ['production', process.env.PROD_DIR ?? root, '', INTERVIEW_URL, NEWSLETTER_URL],
  ['staging', process.env.STAGING_DIR ?? root, 'staging/', STAGING_INTERVIEW_URL, STAGING_NEWSLETTER_URL],
]) {
  execFileSync('pnpm', ['build'], {
    cwd: dir, stdio: 'inherit', env: { ...process.env, DEPLOY_ENV: environment, INTERVIEW_URL: interviewUrl, NEWSLETTER_URL: newsletterUrl, BASE_PATH: base + sub, SPEECH_PATH: `${base}speech/` },
  })
  cpSync(path.join(dir, 'apps/web/dist'), path.join(out, sub), { recursive: true })
  // The speech model is large, so both sites share one folder. Each version has its own name in it.
  const speech = path.join(out, sub, 'speech')
  if (sub && existsSync(speech)) {
    cpSync(speech, path.join(out, 'speech'), { recursive: true })
    rmSync(speech, { recursive: true })
  }
}
