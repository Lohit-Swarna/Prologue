import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const dist = path.resolve('dist')
const base = process.env.BASE_PATH ?? '/'
const environment = process.env.DEPLOY_ENV ?? 'local'
const { about, appPages, languages, loadTexts, render, publicPages, defaultSiteUrl } = await import(pathToFileURL(path.resolve('.ssr/entry-server.js')).href)
await loadTexts()
const siteUrl = process.env.SITE_URL ?? defaultSiteUrl
const template = await readFile(path.join(dist, 'index.html'), 'utf8')

// The only other addresses a page may talk to: the site's own services and, when the assistant is part of the site,
// Claude and GitHub, on the visitor's own key or name, and mail if the site's owner has set up signing in.
const own = process.env.EXTRAS !== 'true' ? '' : ['https://api.anthropic.com', 'https://api.github.com', ...(process.env.GOOGLE_CLIENT_ID ? ['https://gmail.googleapis.com'] : []),
  ...(process.env.MICROSOFT_CLIENT_ID ? ['https://graph.microsoft.com', 'https://login.microsoftonline.com'] : [])].map((o) => ` ${o}`).join('')
const services = [...new Set([process.env.INTERVIEW_URL, process.env.NEWSLETTER_URL].filter(Boolean).map((url) => ` ${new URL(url).origin}`))].join('')
const csp = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; " +
  `connect-src 'self'${own}${services}; media-src 'self'; ` + "worker-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'"
const escape = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
const noindex = '<meta name="robots" content="noindex" />'
const withCsp = template.replace('<!--csp-->', `<meta http-equiv="Content-Security-Policy" content="${csp}" />`)

const firstFile = path.join(dist, 'jobs/first.json')
const firstJson = existsSync(firstFile) ? readFileSync(firstFile, 'utf8') : null
const first = firstJson ? JSON.parse(firstJson) : null
// "<" is escaped, so no job title can close the script element.
const data = firstJson ? `<script type="application/json" id="first-jobs">${firstJson.replaceAll('<', '\\u003c')}</script>` : ''

const prefix = new RegExp(`^(${languages.join('|')})/`)
// A page's texts are fetched along with its program, and not after it.
const assets = readdirSync(path.join(dist, 'assets'))
const texts = (lang) => assets.filter((f) => new RegExp(`^${lang}-[\\w-]+\\.js$`).test(f)).map((f) => `<link rel="modulepreload" href="${base}assets/${f}" />`).join('')
const urls = []
const listed = (page, description) => {
  const english = page.replace(prefix, '')
  urls.push(`<url><loc>${siteUrl}${page}</loc></url>`)
  return [
    `<meta name="description" content="${escape(description)}" />`,
    `<link rel="canonical" href="${siteUrl}${page}" />`,
    ...languages.map((l) => `<link rel="alternate" hreflang="${l}" href="${siteUrl}${l === 'en' ? '' : `${l}/`}${english}" />`),
    `<link rel="alternate" hreflang="x-default" href="${siteUrl}${english}" />`,
    environment === 'production' ? '' : noindex,
  ].join('\n    ')
}
async function write(page, { html, title, lang, head }) {
  // Function replacements, because page text may contain "$&".
  const out = withCsp
    .replace('<html lang="en">', () => `<html lang="${lang}">`)
    .replace(/<title>.*?<\/title>/, () => `<title>${escape(title)}</title>`)
    .replace('<!--head-->', () => head + texts(lang))
    .replace('<!--app-->', () => html)
    .replace('<!--data-->', () => (page.replace(prefix, '') === 'jobs/' ? data : ''))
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

// Where signing in to mail returns to.
if (process.env.EXTRAS !== 'true') for (const file of ['signed-in.html', 'signed-in.js']) await rm(path.join(dist, file))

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
