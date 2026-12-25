import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { brand } from '../../brand.config.ts'

const environment = process.env.DEPLOY_ENV ?? 'local'
const base = process.env.BASE_PATH ?? '/'

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

export default defineConfig({
  base,
  define: { __DEPLOY_ENV__: JSON.stringify(environment) },
  // Inlined fonts would need `data:` in the content security policy.
  build: { assetsInlineLimit: 0 },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'brand-html',
      transformIndexHtml: (html) =>
        html
          .replaceAll('%BRAND%', escape(brand.name))
          .replaceAll('%THEME_KEY%', `${brand.slug}:${environment}:theme`)
          .replaceAll('%BASE%', base),
    },
  ],
})
