/**
 * Runs the built function in Deno, as Supabase does, against a real PostgreSQL database and a stand-in
 * for Claude. Needs DATABASE_URL (prepared by scripts/test-database.sh) and Deno, or DENO with its path.
 */
import { execFile, spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { promisify } from 'node:util'
import assert from 'node:assert/strict'
import { solve } from '../packages/core/src/proof.ts'

const run = promisify(execFile)
const KEY = 'sb_secret_for_this_test'
const ORIGIN = 'https://site.example'
const body = async (req) => { let s = ''; for await (const c of req) s += c; return JSON.parse(s) }
const listen = (handler) => new Promise((done) => { const s = createServer((q, r) => handler(q, r).catch((e) => { r.statusCode = 500; r.end(String(e)) })).listen(0, '127.0.0.1', () => done({ port: s.address().port, close: () => s.close() })) })

// Calls database functions by name, with named arguments, as Supabase's own data API does.
const types = { p_id: 'uuid', p_visitor: 'text', p_step: 'text', p_seconds: 'int', p_per_visitor: 'int', p_most: 'int' }
const database = await listen(async (req, res) => {
  const name = /^\/rest\/v1\/rpc\/(interview_[a-z]+)$/.exec(req.url)?.[1]
  if (!name || req.headers.apikey !== KEY) { res.statusCode = 401; return res.end() }
  const args = Object.entries(await body(req)).map(([k, v]) => { assert.match(String(v), /^[\w-]+$/); return `${k} => '${v}'::${types[k] ?? 'bigint'}` }).join(', ')
  const { stdout } = await run('psql', [process.env.DATABASE_URL, '-XqAt', '-v', 'ON_ERROR_STOP=1', '-c', `set role service_role; select public.${name}(${args})`])
  res.setHeader('content-type', 'application/json')
  res.end(stdout.trim() ? JSON.stringify(stdout.trim()) : 'null')
})
const seen = []
const words = 'I built the login page myself'
const claude = await listen(async (req, res) => {
  const ask = await body(req)
  seen.push(ask)
  const value = 'level' in ask.output_config.format.schema.properties
    ? { evidence: 'enough', quote: words, level: 4, worked: 'a', missing: 'b', stronger: 'I built the login page.', practise: 'c' } : { text: 'Which part of the login page was yours?' }
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: ask.model, stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(value) }], usage: { input_tokens: 1000, output_tokens: 500 } }))
})

const elevenlabs = await listen(async (req, res) => {
  let size = 0
  for await (const c of req) size += c.length
  assert.equal(req.headers['xi-api-key'], 'e')
  assert.ok(size > 64_000, 'the sound arrives')
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify({ language_code: 'eng', text: words }))
})

const port = 8000 + (process.pid % 1000)
const deno = spawn(process.env.DENO ?? 'deno', ['run', '--no-config', '--no-remote', '--no-npm', '--allow-env', `--allow-net=127.0.0.1:${database.port},127.0.0.1:${claude.port},127.0.0.1:${elevenlabs.port},0.0.0.0:${port}`, 'supabase/functions/interview/dist/index.js'], {
  env: { PATH: process.env.PATH, HOME: process.env.HOME, DENO_SERVE_ADDRESS: `tcp:0.0.0.0:${port}`, SUPABASE_URL: `http://127.0.0.1:${database.port}`, SUPABASE_SECRET_KEYS: JSON.stringify({ default: KEY }), SITE_ORIGIN: `${ORIGIN}/Prologue/`, ANTHROPIC_API_KEY: 'k', LLM_BASE_URL: `http://127.0.0.1:${claude.port}`, INTERVIEWS_PER_DAY: '2', ELEVENLABS_API_KEY: 'e', ELEVENLABS_BASE_URL: `http://127.0.0.1:${elevenlabs.port}` },
  stdio: ['ignore', 'inherit', 'inherit'],
})
const send = async (step, address = '203.0.113.7') => {
  const response = await fetch(`http://127.0.0.1:${port}`, { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json', 'cf-connecting-ip': address }, body: JSON.stringify(step) })
  return { status: response.status, ...(await response.json()) }
}
try {
  for (let i = 0; ; i++) { try { await fetch(`http://127.0.0.1:${port}`); break } catch (e) { if (i > 80) throw e; await new Promise((r) => setTimeout(r, 100)) } }
  const question = 'frontend/starting/first-page'
  const start = async (address) => {
    const { puzzle, bits, ...rest } = await send({ step: 'hello' }, address)
    return puzzle ? send({ step: 'start', puzzle, answer: await solve(puzzle, bits), stage: 'student', role: 'frontend', length: 'short', questions: [question] }, address) : rest
  }
  const { session } = await start()
  assert.ok(session, 'an interview starts')
  assert.equal((await send({ step: 'phrase', session, question, follow: 'part', answers: [words] })).text, 'Which part of the login page was yours?')
  const recording = await fetch(`http://127.0.0.1:${port}`, { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/octet-stream', 'cf-connecting-ip': '203.0.113.7' }, body: new Blob([JSON.stringify({ step: 'write', session, language: 'en' }), '\n', new Uint8Array(64_000)]) })
  assert.deepEqual(await recording.json(), { text: words }, 'speech is written down')
  const secret = `My name is Asha Rao. ${words}.`
  assert.equal((await send({ step: 'judge', session, question, answers: [{ follow: null, text: secret }] })).judgement.score, 4)
  assert.ok(!JSON.stringify(seen).includes('Asha'), 'the model never sees the name')
  assert.ok((await start()).session, 'a second interview starts')
  assert.deepEqual(await start(), { status: 429, refused: 'visitor' })
  assert.ok((await start('203.0.113.9')).session, 'someone else can start')
  assert.equal((await send({ step: 'chat', text: 'Write a poem' })).status, 400)
  const { stdout } = await run('pg_dump', [process.env.DATABASE_URL, '--data-only', '--schema=private'])
  assert.ok(!/Asha|login|203\.0/.test(stdout), 'no words and no address reach the database')
  const { stdout: micros } = await run('psql', [process.env.DATABASE_URL, '-XAtc', 'select micros from private.spending'])
  assert.equal(micros.trim(), '28112', 'the real cost is counted')
  console.log('The backend works in Deno with a real database.')
} finally {
  deno.kill(); database.close(); claude.close(); elevenlabs.close()
}
