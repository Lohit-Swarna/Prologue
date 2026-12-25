import { defineConfig } from 'vite'

/** Puts the function and everything it uses into one file, because Supabase only uploads its own folder. */
export default defineConfig({
  ssr: { noExternal: true, target: 'webworker' },
  build: { ssr: 'functions/interview/index.ts', outDir: 'functions/interview/dist', target: 'es2023', minify: false, rolldownOptions: { output: { entryFileNames: 'index.js', format: 'es' } } },
})
