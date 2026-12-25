import { restoredPath } from '@prologue/core'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App.tsx'
import { LanguageFromPath } from './Root.tsx'
import './styles.css'

const base = import.meta.env.BASE_URL
const restored = restoredPath(location.search, base)
if (restored !== null && location.pathname === `${base}app.html`) history.replaceState(null, '', restored)

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root')
const app = (
  <StrictMode>
    <BrowserRouter basename={base}>
      <LanguageFromPath><App /></LanguageFromPath>
    </BrowserRouter>
  </StrictMode>
)
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
