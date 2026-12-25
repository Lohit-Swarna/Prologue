// Serves site/ the way GitHub Pages does: under a subpath, with folder redirects and one root 404.html.
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '../site')
const base = process.env.SITE_BASE ?? '/prologue/'
const port = Number(process.env.PORT ?? 4173)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.xml': 'application/xml', '.wasm': 'application/wasm' }

createServer((req, res) => {
  const { pathname, search } = new URL(req.url ?? '/', 'http://localhost')
  const send = (status, file) => {
    const body = readFileSync(file)
    res.writeHead(status, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream', 'content-length': body.length })
    res.end(req.method === 'HEAD' ? undefined : body)
  }
  if (!pathname.startsWith(base)) return res.writeHead(404).end('Outside the site')
  let file = path.join(root, decodeURIComponent(pathname.slice(base.length)))
  if (file !== root && !file.startsWith(root + path.sep)) return res.writeHead(400).end()
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!pathname.endsWith('/')) return res.writeHead(301, { location: pathname + '/' + search }).end()
    file = path.join(file, 'index.html')
  }
  if (existsSync(file)) return send(200, file)
  send(404, path.join(root, '404.html'))
}).listen(port, () => console.log(`http://localhost:${port}${base}`))
