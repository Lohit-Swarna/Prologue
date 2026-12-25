import { existsSync, readFileSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const dist = path.resolve('dist')
const base = process.env.BASE_PATH ?? '/'
const environment = process.env.DEPLOY_ENV ?? 'local'
const { about, appPages, render, publicPages, defaultSiteUrl } = await import(pathToFileURL(path.resolve('.ssr/entry-server.js')).href)
const siteUrl = process.env.SITE_URL ?? defaultSiteUrl
const template = await readFile(path.join(dist, 'index.html'), 'utf8')

// Only a site with an AI interviewer may talk to another address, and only to that one.
const interviewer = process.env.INTERVIEW_URL ? ` ${new URL(process.env.INTERVIEW_URL).origin}` : ''
const csp = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; " +
  `connect-src 'self'${interviewer}; ` + "worker-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'"
const escape = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
const noindex = '<meta name="robots" content="noindex" />'
const withCsp = template.replace('<!--csp-->', `<meta http-equiv="Content-Security-Policy" content="${csp}" />`)

const firstFile = path.join(dist, 'jobs/first.json')
const firstJson = existsSync(firstFile) ? readFileSync(firstFile, 'utf8') : null
const first = firstJson ? JSON.parse(firstJson) : null
// "<" is escaped, so no job title can close the script element.
const data = firstJson ? `<script type="application/json" id="first-jobs">${firstJson.replaceAll('<', '\\u003c')}</script>` : ''

const urls = []
const listed = (page, description) => {
  const english = page.replace(/^hi\//, '')
  urls.push(`<url><loc>${siteUrl}${page}</loc></url>`)
  return [
    `<meta name="description" content="${escape(description)}" />`,
    `<link rel="canonical" href="${siteUrl}${page}" />`,
    `<link rel="alternate" hreflang="en" href="${siteUrl}${english}" />`,
    `<link rel="alternate" hreflang="hi" href="${siteUrl}hi/${english}" />`,
    environment === 'production' ? '' : noindex,
  ].join('\n    ')
}
async function write(page, { html, title, lang, head }) {
  // Function replacements, because page text may contain "$&".
  const out = withCsp
    .replace('<html lang="en">', () => `<html lang="${lang}">`)
    .replace(/<title>.*?<\/title>/, () => `<title>${escape(title)}</title>`)
    .replace('<!--head-->', () => head)
    .replace('<!--app-->', () => html)
    .replace('<!--data-->', () => (/^(hi\/)?$/.test(page) ? data : ''))
  const file = path.join(dist, page, 'index.html')
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, out)
}
for (const page of publicPages) {
  const made = render(base + page, first)
  await write(page, { ...made, head: listed(page, made.description) })
}
for (const page of appPages) {
  const { title, lang, description } = about(page)
  await write(page, { html: '', title, lang, head: description ? listed(page, description) : noindex })
}

const shell = withCsp.replace('<!--app-->', '').replace('<!--head-->', noindex).replace('<!--data-->', '')
await writeFile(path.join(dist, 'app.html'), shell)
await writeFile(
  path.join(dist, '404.html'),
  environment === 'production'
    ? shell.replace('<script ', () => `<script src="${base}staging-redirect.js" data-staging="${base}staging/"></script>\n    <script `)
    : shell,
)
if (environment === 'production') {
  await writeFile(path.join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`)
}
await rm('.ssr', { recursive: true })
console.log(`Prerendered ${publicPages.length + appPages.length} pages for ${environment} at ${base}`)
