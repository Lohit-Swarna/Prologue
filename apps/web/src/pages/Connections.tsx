import { builtInSkills, githubName, githubSkills, models, openExtra, plainName, readServer, serversIn, type AppName, type Extras, type Model } from '@prologue/assistant'
import { checkKey, type Problem } from '@prologue/assistant/chat'
import { skillName } from '@prologue/skills/names'
import { useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { BrandIcon } from '../brand-icons.tsx'
import { changeExtras, changeSecrets, extrasStore, mailToken, signInIds, useSecrets } from '../extras.ts'
import { Icon } from '../icons.tsx'
import { signIn } from '../mail-sign-in.ts'
import { edit } from '../ProfilePanel.tsx'
import { useSetup } from '../profile.ts'
import { parseRoute, pathTo } from '../routes.ts'

const field = 'h-12 w-full rounded-full border border-field bg-sheet px-5 placeholder:text-quiet'

function Tile({ icon, name, body, on = false, children }: { icon: string; name: string; body: ReactNode; on?: boolean; children?: ReactNode }) {
  const { t } = useTranslation('connect')
  return (
    <li className="flex flex-col rounded-[24px] border border-line p-5">
      <div className="flex items-center gap-3"><BrandIcon name={icon} /><h3 className="min-w-0 flex-1 font-semibold break-words">{name}</h3>{on && <span className="stage">{t('on')}</span>}</div>
      <p className="mt-3 text-quiet">{body}</p>
      <div className="mt-auto flex flex-wrap gap-2 pt-4 empty:hidden">{children}</div>
    </li>
  )
}
function Section({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return <section className="mt-12"><h2>{title}</h2><p className="mt-1 max-w-[65ch] text-quiet">{body}</p>{children}</section>
}

function Claude({ model }: { model: Model }) {
  const { t } = useTranslation('connect')
  const { language } = parseRoute(useLocation().pathname)
  const { claude } = useSecrets()
  const id = useId()
  const [typed, setTyped] = useState('')
  const [checking, setChecking] = useState(false)
  const [problem, setProblem] = useState<Problem | null>(null)
  const connect = async () => {
    const key = typed.trim()
    if (!key) return
    setChecking(true)
    const found = await checkKey(key)
    setChecking(false)
    setProblem(found)
    if (!found) { changeSecrets({ claude: key }); setTyped('') }
  }
  return (
    <section className="mt-9 rounded-[28px] bg-soft p-5 sm:p-7">
      <div className="flex items-center gap-3"><BrandIcon name="claude" /><h2 className="flex-1">Claude</h2>{claude && <span className="stage">{t('on')}</span>}</div>
      <p className="mt-3 max-w-[65ch]">{t('claude.body')}</p>
      {claude ? (
        <div className="mt-5 flex flex-wrap items-end gap-3">
          <label className="text-sm text-quiet">{t('claude.model')}
            <select value={model} onChange={(e) => changeExtras(() => ({ model: e.target.value as Model }))} className="mt-1 block h-11 rounded-full border border-field bg-sheet px-4 text-base text-ink">{models.map((m) => <option key={m} value={m}>{t(`claude.models.${m}`)}</option>)}</select>
          </label>
          <Link to={pathTo(language, 'assistant')} className="button-main">{t('claude.open')}</Link>
          <button type="button" className="button" onClick={() => changeSecrets({ claude: '' })}>{t('forget')}</button>
        </div>
      ) : (
        <form className="mt-5" onSubmit={(e) => { e.preventDefault(); void connect() }}>
          <label htmlFor={id} className="font-medium">{t('claude.key')}</label>
          <div className="mt-1 flex flex-wrap gap-2">
            <input id={id} type="password" autoComplete="off" spellCheck={false} maxLength={300} placeholder="sk-ant-…" value={typed} onChange={(e) => setTyped(e.target.value)} aria-describedby={`${id}-note`} className={`${field} max-w-md flex-1 basis-60`} />
            <button type="submit" className="button-main" disabled={checking}>{t(checking ? 'checking' : 'connect')}</button>
          </div>
          <p role="status" className="mt-2 empty:hidden">{problem ? t(problem === 'key' ? 'claude.wrong' : 'claude.unchecked') : ''}</p>
          <div id={`${id}-note`} className="mt-3 max-w-[65ch] text-quiet"><p>{t('claude.kept')}</p><p className="mt-1">{t('claude.costs')}</p></div>
          <a className="link" href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener noreferrer">{t('claude.get')}</a>
        </form>
      )}
    </section>
  )
}

function App({ name, on }: { name: AppName; on: boolean }) {
  const { t } = useTranslation('connect')
  useSecrets()
  const [waiting, setWaiting] = useState(false)
  const [failed, setFailed] = useState(false)
  const box = name === 'calendar' ? null : name
  const reads = box !== null && mailToken(box) !== null
  const toggle = () => {
    changeExtras((e) => ({ apps: on ? e.apps.filter((a) => a !== name) : [...e.apps, name] }))
    if (on && box) changeSecrets({ [box]: null })
  }
  const allow = async () => { if (!box) return; setWaiting(true); setFailed(false); setFailed(!(await signIn(box))); setWaiting(false) }
  return (
    <Tile icon={name} name={t(`apps.${name}.name`)} on={on} body={<>{t(`apps.${name}.body`)}{box && <span className="mt-2 block">{t(reads ? 'apps.reads' : signInIds[box] ? 'apps.canRead' : 'apps.noRead')}</span>}{failed && <span role="alert" className="mt-2 block text-ink">{t('apps.failed')}</span>}</>}>
      <button type="button" className={on ? 'button' : 'button-main'} aria-label={`${t(on ? 'disconnect' : 'connect')}: ${t(`apps.${name}.name`)}`} onClick={toggle}>{t(on ? 'disconnect' : 'connect')}</button>
      {on && box && signInIds[box] && !reads && <button type="button" className="button" disabled={waiting} onClick={() => void allow()}>{t(waiting ? 'apps.waiting' : 'apps.allow')}</button>}
    </Tile>
  )
}

function GitHub({ user }: { user: string | null }) {
  const { t } = useTranslation('connect')
  const { skills } = useSetup().value.profile
  const id = useId()
  const [typed, setTyped] = useState('')
  const [found, setFound] = useState<string[] | null>(null)
  const [note, setNote] = useState<'unknown' | 'busy' | 'failed' | 'looking' | null>(null)
  const look = async (name: string | null) => {
    if (!name) { setNote('unknown'); return }
    setNote('looking')
    const result = await githubSkills(name).catch(() => 'failed' as const)
    if (typeof result === 'string') { setNote(result); return }
    changeExtras(() => ({ github: name }))
    setFound(result)
    setNote(null)
  }
  const fresh = found?.filter((s) => !skills.includes(s)) ?? []
  return (
    <Tile icon="github" name={user ? `GitHub: ${user}` : 'GitHub'} on={!!user} body={t('github.body')}>
      {!user && (
        <form className="flex w-full flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); void look(githubName(typed)) }}>
          <label htmlFor={id} className="sr-only">{t('github.user')}</label>
          <input id={id} type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={80} placeholder={t('github.user')} value={typed} onChange={(e) => setTyped(e.target.value)} className={`${field} flex-1 basis-40`} />
          <button type="submit" className="button-main">{t('connect')}</button>
        </form>
      )}
      <div role="status" className="w-full empty:hidden">
        {note && <p>{t(`github.${note}`)}</p>}
        {found && !note && <p>{t(fresh.length ? 'github.found' : 'github.nothing')}</p>}
      </div>
      {fresh.map((s) => <button key={s} type="button" className="chip" onClick={() => edit({ skills: [...skills, s] })}>+ {skillName(s)}</button>)}
      {user && <>{!found && <button type="button" className="button-main" onClick={() => void look(user)}>{t('github.look')}</button>}
        <button type="button" className="button" aria-label={`${t('disconnect')}: GitHub`} onClick={() => { changeExtras(() => ({ github: null })); setFound(null) }}>{t('disconnect')}</button></>}
    </Tile>
  )
}

function Switch({ name, on, change }: { name: string; on: boolean; change: () => void }) {
  return <label className="relative inline-flex min-h-11 items-center has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"><input type="checkbox" role="switch" className="peer absolute inset-0 z-10 cursor-pointer opacity-0" checked={on} onChange={change} aria-label={name} /><span aria-hidden="true" className="h-7 w-12 rounded-full bg-field p-1 transition-colors duration-150 peer-checked:bg-ink after:block after:size-5 after:rounded-full after:bg-sheet after:transition-transform after:duration-150 peer-checked:after:translate-x-5" /></label>
}
const toggleOff = (name: string) => changeExtras((e) => ({ off: e.off.includes(name) ? e.off.filter((o) => o !== name) : [...e.off, name] }))

function SkillsAndPlugins({ extras }: { extras: Extras }) {
  const { t } = useTranslation('connect')
  const [note, setNote] = useState<{ added: string } | 'failed' | null>(null)
  const open = async (file: File) => {
    const extra = openExtra(file.name, new Uint8Array(await file.arrayBuffer()))
    if (!extra) { setNote('failed'); return }
    const { name } = 'skill' in extra ? extra.skill : extra.plugin
    // Adding it again replaces it, and switches it on.
    changeExtras((e) => ({ off: e.off.filter((o) => o !== name), ...('skill' in extra ? { skills: [...e.skills.filter((s) => s.name !== name), extra.skill] } : { plugins: [...e.plugins.filter((p) => p.name !== name), extra.plugin] }) }))
    setNote({ added: name })
  }
  const row = (name: string, body: string, remove?: () => void, title = name) => (
    <li key={name} className="flex items-center gap-4 border-t border-line py-3 first:border-0">
      <div className="min-w-0 flex-1"><h3 className="font-semibold break-words">{title}</h3><p className="text-quiet break-words">{body}</p></div>
      {remove && <button type="button" className="link" aria-label={`${t('remove')}: ${name}`} onClick={remove}>{t('remove')}</button>}
      <Switch name={title} on={!extras.off.includes(name)} change={() => toggleOff(name)} />
    </li>
  )
  const mine = extras.skills.map((s) => s.name)
  return (
    <>
      <Section title={t('skills.title')} body={t('skills.body')}>
        <ul className="mt-4 rounded-[24px] border border-line px-5 py-2">
          {builtInSkills.filter((s) => !mine.includes(s.name)).map((s) => row(s.name, t(`skills.own.${s.name}`), undefined, s.name.charAt(0).toUpperCase() + s.name.slice(1).replaceAll('-', ' ')))}
          {extras.skills.map((s) => row(s.name, s.description, () => changeExtras((e) => ({ skills: e.skills.filter((x) => x.name !== s.name) }))))}
        </ul>
      </Section>
      <Section title={t('plugins.title')} body={t('plugins.body')}>
        {extras.plugins.length > 0 && <ul className="mt-4 rounded-[24px] border border-line px-5 py-2">{extras.plugins.map((p) => row(p.name, [p.description, [...p.skills, ...p.servers].map((x) => x.name).join(', ')].filter(Boolean).join(' · '), () => changeExtras((e) => ({ plugins: e.plugins.filter((x) => x.name !== p.name) }))))}</ul>}
        <label className="button relative mt-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">{t('plugins.add')}
          <input type="file" accept=".md,.zip,.skill,.plugin" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void open(file) }} />
        </label>
        <p className="mt-2 max-w-[65ch] text-sm text-quiet">{t('plugins.note')}</p>
        <p role="status" className="mt-2 empty:hidden">{note === 'failed' ? t('plugins.failed') : note ? t('plugins.added', { name: note.added }) : ''}</p>
      </Section>
    </>
  )
}

const presets = [['github', 'GitHub', 'https://api.githubcopilot.com/mcp/'], ['linear', 'Linear', 'https://mcp.linear.app/mcp'], ['huggingface', 'Hugging Face', 'https://huggingface.co/mcp']] as const

function Servers({ extras }: { extras: Extras }) {
  const { t } = useTranslation('connect')
  const { servers: tokens } = useSecrets()
  const id = useId()
  const [form, setForm] = useState({ name: '', url: '', token: '' })
  const [wrong, setWrong] = useState(false)
  const all = serversIn(extras)
  const save = () => {
    const server = readServer(form)
    setWrong(!server)
    if (!server) return
    changeExtras((e) => ({ servers: [...e.servers.filter((s) => s.name !== server.name), server] }))
    changeSecrets({ servers: { ...tokens, [server.name]: form.token.trim() } })
    setForm({ name: '', url: '', token: '' })
  }
  const input = (name: keyof typeof form, type: string, most: number) => (
    <div><label htmlFor={`${id}-${name}`} className="text-sm text-quiet">{t(`servers.${name}`)}</label>
      <input id={`${id}-${name}`} type={type} autoComplete="off" spellCheck={false} maxLength={most} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} className={`${field} mt-1`} /></div>
  )
  return (
    <Section title={t('servers.title')} body={t('servers.body')}>
      {all.length > 0 && <ul className="mt-4 grid gap-3 sm:grid-cols-2">{all.map((s) => (
        <Tile key={s.name} icon={presets.find(([, , url]) => url === s.url)?.[0] ?? 'mcp'} name={s.name} on={!!tokens[s.name]} body={<span className="break-all">{s.url}{!tokens[s.name] && <span className="mt-2 block break-normal">{t('servers.noToken')}</span>}</span>}>
          <button type="button" className="button" aria-label={`${t('servers.change')}: ${s.name}`} onClick={() => { setForm({ name: s.name, url: s.url, token: '' }); document.getElementById(`${id}-token`)?.focus() }}>{t('servers.change')}</button>
          {extras.servers.some((x) => x.name === s.name) && <button type="button" className="button" aria-label={`${t('remove')}: ${s.name}`} onClick={() => { changeExtras((e) => ({ servers: e.servers.filter((x) => x.name !== s.name) })); changeSecrets({ servers: { ...tokens, [s.name]: '' } }) }}>{t('remove')}</button>}
        </Tile>))}</ul>}
      <form className="mt-4 rounded-[24px] border border-line p-5" onSubmit={(e) => { e.preventDefault(); save() }}>
        <div className="flex flex-wrap gap-2">{presets.map(([icon, name, url]) => <button key={icon} type="button" className="flex items-center gap-3 rounded-[20px] border border-line p-2 pr-5 font-medium hover:border-field" onClick={() => { setForm({ name: plainName(name), url, token: '' }); document.getElementById(`${id}-token`)?.focus() }}><BrandIcon name={icon} />{name}</button>)}</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">{input('name', 'text', 40)}{input('url', 'url', 300)}{input('token', 'password', 4000)}</div>
        <p className="mt-3 flex max-w-[65ch] items-start gap-2.5 text-quiet"><Icon name="privacy" /><span>{t('servers.careful')}</span></p>
        <button type="submit" className="button-main mt-4">{t('servers.add')}</button>
        <p role="status" className="mt-2 empty:hidden">{wrong ? t('servers.wrong') : ''}</p>
      </form>
    </Section>
  )
}

export default function Connections() {
  const { t } = useTranslation('connect')
  const { value: extras, saving } = extrasStore.use()
  return (
    <div className="mx-auto max-w-4xl">
      <h1>{t('heading')}</h1>
      <p className="mt-3 max-w-[60ch] text-lg text-quiet">{t('intro')}</p>
      {saving === 'failed' && <p role="alert" className="mt-4 rounded-2xl bg-dawn px-4 py-3 text-on-dawn">{t('translation:saved.failed')}</p>}
      <Claude model={extras.model} />
      <Section title={t('apps.title')} body={t('apps.intro')}>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {(['gmail', 'outlook', 'calendar'] as const).map((name) => <App key={name} name={name} on={extras.apps.includes(name)} />)}
          <GitHub user={extras.github} />
        </ul>
      </Section>
      <SkillsAndPlugins extras={extras} />
      <Servers extras={extras} />
    </div>
  )
}
