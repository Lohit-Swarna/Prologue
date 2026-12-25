import { defineConfig } from 'vite'

const name = process.env.FUNCTION ?? 'interview'
/** Puts the function and everything it uses into one file, because Supabase only uploads its own folder. */
export default defineConfig({
  ssr: { noExternal: true, target: 'webworker' },
  build: { ssr: `functions/${name}/index.ts`, outDir: `functions/${name}/dist`, target: 'es2023', minify: false, rolldownOptions: { output: { entryFileNames: 'index.js', format: 'es' } } },
})
