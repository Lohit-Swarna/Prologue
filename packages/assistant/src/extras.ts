import { strFromU8, unzipSync } from 'fflate'
import { builtInSkills } from './built-in-skills.ts'

/** Instructions for one kind of task, in the SKILL.md format (https://agentskills.io). Only the text is used. */
export interface Skill { name: string; description: string; body: string }
/** A remote MCP server. Its token is not here, because this is kept and tokens are not. */
export interface Server { name: string; url: string }
export interface Plugin { name: string; description: string; skills: Skill[]; servers: Server[] }
export const models = ['claude-opus-5-6', 'claude-sonnet-5-6', 'claude-haiku-5-5'] as const
export type Model = (typeof models)[number]
export const apps = ['gmail', 'outlook', 'calendar'] as const
export type AppName = (typeof apps)[number]

/** What someone connected or added. No key or token is ever in here. */
export interface Extras { model: Model; github: string | null; apps: AppName[]; skills: Skill[]; plugins: Plugin[]; servers: Server[]; off: string[] }
export const noExtras: Extras = { model: 'claude-opus-5-6', github: null, apps: [], skills: [], plugins: [], servers: [], off: [] }

const MAX_BODY = 30_000
const MAX_FILE = 2_000_000
const MOST = 30
const record = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v.slice(0, MOST) : [])
const line = (v: unknown, most: number): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, most) : '')
/** The Claude API takes only these characters in a server's name. */
export const plainName = (v: unknown): string => line(v, 60).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)

function readSkill(v: unknown): Skill | null {
  const { name, description, body } = record(v)
  const skill = { name: plainName(name), description: line(description, 1024), body: typeof body === 'string' ? body.trim() : '' }
  return skill.name && skill.description && skill.body && skill.body.length <= MAX_BODY ? skill : null
}
export function readServer(v: unknown): Server | null {
  const { name, url } = record(v)
  try {
    const address = new URL(typeof url === 'string' ? url.trim() : '')
    // Addresses can hold a password or a key, which must not be kept.
    if (address.protocol !== 'https:' || address.username || address.password || address.search || address.hash) return null
    const plain = plainName(name) || plainName(address.hostname)
    return { name: plain, url: address.href }
  } catch { return null }
}
const some = <T>(values: unknown[], read: (v: unknown) => T | null): T[] => values.map(read).filter((x) => x !== null)
const byName = <T extends { name: string }>(items: T[]): T[] => [...new Map(items.map((i) => [i.name, i])).values()]
function readPlugin(v: unknown): Plugin | null {
  const { name, description, skills, servers } = record(v)
  const plugin = { name: plainName(name), description: line(description, 300), skills: byName(some(list(skills), readSkill)), servers: byName(some(list(servers), readServer)) }
  return plugin.name && (plugin.skills.length || plugin.servers.length) ? plugin : null
}
/** Reads what was kept or loaded from a file, and leaves out anything that does not belong. */
export function readExtras(v: unknown): Extras {
  const saved = record(v)
  return {
    model: models.find((m) => m === saved.model) ?? noExtras.model,
    github: typeof saved.github === 'string' ? githubName(saved.github) : null,
    apps: apps.filter((a) => list(saved.apps).includes(a)),
    skills: byName(some(list(saved.skills), readSkill)), plugins: byName(some(list(saved.plugins), readPlugin)), servers: byName(some(list(saved.servers), readServer)),
    off: list(saved.off).filter((x) => typeof x === 'string').map(plainName),
  }
}
/** A GitHub user name, also from a profile address. */
export function githubName(typed: string): string | null {
  const name = typed.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/^@|\/$/g, '')
  return /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(name) ? name : null
}

/** Reads a SKILL.md: a few "name: value" lines between two "---", then the instructions. */
export function parseSkill(text: string): Skill | null {
  const found = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/.exec(text)
  if (!found) return null
  const values = new Map<string, string>()
  let key = ''
  for (const row of (found[1] ?? '').split(/\r?\n/)) {
    const start = /^([\w-]+):\s*(.*)$/.exec(row)
    if (start) { key = start[1] ?? ''; values.set(key, /^[>|][+-]?$/.test(start[2] ?? '') ? '' : start[2] ?? '') }
    // Longer values go on over indented lines.
    else if (key && /^\s+\S/.test(row)) values.set(key, `${values.get(key) ?? ''} ${row.trim()}`)
  }
  const value = (name: string) => (values.get(name) ?? '').trim().replace(/^(["'])([\s\S]*)\1$/, '$2')
  return readSkill({ name: value('name'), description: value('description'), body: found[2] })
}

const parse = (text: string | undefined): Record<string, unknown> => { try { return record(JSON.parse(text ?? '')) } catch { return {} } }
/**
 * Reads a skill, or a plugin in Claude Code's format as a .zip. From a plugin it takes the skills and the
 * addresses of remote servers. Hooks, scripts, commands and local servers cannot run here and are left out.
 */
export function openExtra(fileName: string, bytes: Uint8Array): { skill: Skill } | { plugin: Plugin } | null {
  if (bytes.length > MAX_FILE) return null
  if (!/\.(zip|skill|plugin)$/i.test(fileName)) {
    const skill = parseSkill(strFromU8(bytes))
    return skill && { skill }
  }
  const files = new Map<string, string>()
  let size = 0
  try {
    const wanted = (name: string) => /(^|\/)(SKILL\.md|\.mcp\.json|\.claude-plugin\/plugin\.json)$/.test(name)
    // The size is checked before unpacking, so that a small file cannot become a huge one.
    const unpacked = unzipSync(bytes, { filter: (f) => wanted(f.name) && f.originalSize <= 200_000 && (size += f.originalSize) <= MAX_FILE })
    for (const [name, content] of Object.entries(unpacked)) files.set(name, strFromU8(content))
  } catch { return null }
  const ending = (end: string) => [...files].find(([name]) => name === end || name.endsWith(`/${end}`))?.[1]
  const skills = [...files].filter(([name]) => name.endsWith('SKILL.md')).map(([, text]) => parseSkill(text)).filter((s) => s !== null)
  const about = parse(ending('.claude-plugin/plugin.json'))
  const { mcpServers = {}, ...flat } = parse(ending('.mcp.json'))
  const servers = Object.entries({ ...flat, ...record(mcpServers), ...record(about.mcpServers) }).map(([name, server]) => ({ name, url: record(server).url }))
  if (!about.name && skills.length === 1 && skills[0] && !servers.length) return { skill: skills[0] }
  const plugin = readPlugin({ name: about.name ?? fileName.replace(/\.\w+$/, ''), description: about.description, skills, servers })
  return plugin && { plugin }
}

/** Everything that is switched on. If two share a name, the person's own skill wins over a plugin's, and that over ours. */
export function skillsIn({ skills, plugins, off }: Extras): Skill[] {
  const on = plugins.filter((p) => !off.includes(p.name))
  return byName([...builtInSkills, ...on.flatMap((p) => p.skills), ...skills]).filter((s) => !off.includes(s.name))
}
export function serversIn({ servers, plugins, off }: Extras): Server[] {
  return byName([...plugins.filter((p) => !off.includes(p.name)).flatMap((p) => p.servers), ...servers])
}
export { builtInSkills }
