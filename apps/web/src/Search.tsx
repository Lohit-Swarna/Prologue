import { writeFilters, type Filters, type Home } from '@prologue/core'
import { lazy, Suspense, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from './icons.tsx'

// Loaded when it is opened, to keep the first page small.
const FilterPanel = lazy(() => import('./FilterPanel.tsx'))

function Box({ filters, change, ready }: { filters: Filters; change: (f: Filters) => void; ready: boolean }) {
  const { t } = useTranslation()
  const id = useId()
  // The browser owns the text, so nothing React does can undo a letter. Text typed before the page
  // had started is picked up once it has. A change from elsewhere, such as Clear, replaces the text.
  const box = useRef<HTMLInputElement>(null)
  // What was typed here and not yet seen in the address. Null until the page has started.
  const sent = useRef<string[] | null>(null)
  useEffect(() => {
    if (!ready || !box.current) return
    const typedEarly = sent.current === null ? box.current.value : ''
    if (typedEarly && typedEarly !== filters.query) {
      sent.current = [typedEarly]
      change({ ...filters, query: typedEarly })
      return
    }
    const at = sent.current?.indexOf(filters.query) ?? -1
    if (at < 0) box.current.value = filters.query
    sent.current = at < 0 ? [filters.query] : (sent.current?.slice(at) ?? [])
  }, [ready, filters, change])
  return (
    <div className="flex min-w-0 flex-1 basis-full items-center sm:basis-0 gap-3 rounded-full border border-field bg-sheet px-5 focus-within:border-ink">
      <Icon name="search" />
      <label htmlFor={id} className="sr-only">{t('home.search')}</label>
      <input ref={box} id={id} type="text" inputMode="search" enterKeyHint="search" autoComplete="off" maxLength={80} defaultValue="" placeholder={t('home.placeholder')}
        onChange={(e) => { if (ready) { sent.current?.push(e.target.value); change({ ...filters, query: e.target.value }) } }}
        className="h-12 min-w-0 flex-1 bg-transparent outline-none placeholder:text-quiet" />
      {filters.query && <button type="button" className="tap -mr-3 justify-center rounded-full hover:bg-soft" aria-label={t('home.clear')} onClick={() => change({ ...filters, query: '' })}><Icon name="close" /></button>}
    </div>
  )
}

/** Everything that narrows a list is behind one button. With all jobs, the search box is beside it. */
export function Search({ country, filters, change, ready, withBox, children }: { children: ReactNode; country: Home | null; ready: boolean; filters: Filters; change: (f: Filters) => void; withBox: boolean }) {
  const { t } = useTranslation()
  const id = useId()
  const [open, setOpen] = useState(false)
  const count = writeFilters(withBox ? { ...filters, query: '' } : filters).size
  const box = <Box filters={filters} change={change} ready={ready} />
  return (
    <search className="mt-4 block">
      <div className="flex flex-wrap gap-2">
        {withBox && box}
        <button type="button" aria-expanded={open} aria-controls={id} className="button aria-expanded:border-ink" onClick={() => setOpen(!open)}><Icon name="settings" />{count ? t('home.filtersOn', { count }) : t('home.filters')}</button>
        {children}
      </div>
      <div id={id} hidden={!open} className="mt-3 rounded-[24px] bg-soft p-4">
        {open && <>
          {!withBox && <div className="mb-3 flex">{box}</div>}
          <Suspense fallback={<p role="status">{t('loading')}</p>}><FilterPanel country={country} filters={filters} change={change} /></Suspense>
        </>}
      </div>
    </search>
  )
}
