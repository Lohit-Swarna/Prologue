// Loads the deployed pages and every script, style and icon they name. Fails if any is missing.
const site = process.argv[2]
if (!site) throw new Error('Usage: node scripts/check-live.mjs <site URL>')

async function problems() {
  const found = []
  for (const [page, status] of [['', 200], ['jobs/', 200], ['privacy/', 200], ['hi/', 200], ['staging/', 200], ['practice/', 200], ['hi/settings/', 200], ['es/', 200], ['ja/practice/', 200], ['nope/', 404]]) {
    const url = new URL(page, site)
    const response = await fetch(url)
    const html = await response.text()
    if (response.status !== status) found.push(`${url} returned ${response.status}, expected ${status}`)
    const files = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css|svg))"/g)].map((m) => new URL(m[1], url))
    if (!files.some((f) => f.pathname.endsWith('.js'))) found.push(`${url} is not the app`)
    for (const file of files) {
      const { status: got } = await fetch(file)
      if (got !== 200) found.push(`${file} returned ${got}, needed by ${url}`)
    }
  }
  return found
}

let found = []
const attempts = Number(process.env.ATTEMPTS ?? 6)
for (let attempt = 1; attempt <= attempts; attempt++) {
  found = await problems()
  if (!found.length) break
  // A new deployment can take a short while to reach every server.
  if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 10_000))
}
if (found.length) {
  console.error(found.join('\n'))
  process.exit(1)
}
console.log(`Live pages and their files load at ${site}`)
