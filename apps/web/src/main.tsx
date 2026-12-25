import { restoredPath } from '@prologue/core'
import type { FirstPage } from '@prologue/jobs/types'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App.tsx'
import { FirstPageContext } from './jobs-data.ts'
import { prepareTexts } from './i18n.ts'
import { LanguageFromPath } from './Root.tsx'
import { parseRoute } from './routes.ts'
import './styles.css'

const base = import.meta.env.BASE_URL
const restored = restoredPath(location.search, base)
if (restored !== null && location.pathname === `${base}app.html`) history.replaceState(null, '', restored)

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root')
const data = document.getElementById('first-jobs')?.textContent
const first = data ? (JSON.parse(data) as FirstPage) : null
const app = (
  <StrictMode>
    {/* Transitions would delay the search box, which reads its text from the address, and lose typed letters. */}
    <BrowserRouter basename={base} useTransitions={false}>
      <FirstPageContext value={first}><LanguageFromPath><App /></LanguageFromPath></FirstPageContext>
    </BrowserRouter>
  </StrictMode>
)
await prepareTexts(parseRoute(`/${location.pathname.slice(base.length)}`).language)
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
