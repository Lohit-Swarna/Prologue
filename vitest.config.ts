import { defineConfig } from 'vitest/config'
export default defineConfig({
  define: { __EXTRAS__: 'false', __NEWSLETTER_URL__: '""', __DEPLOY_ENV__: '"test"' },
  test: {
    include: ['packages/**/*.test.ts', 'evals/**/*.test.ts', 'apps/web/src/**/*.test.ts'],
    coverage: {
      include: ['packages/core/src/**', 'packages/jobs/src/**', 'packages/role-packs/src/**', 'packages/interviewer/src/**', 'packages/assistant/src/**', 'packages/newsletter/src/**'],
      // Command-line entry points. The logic they call is covered.
      exclude: ['**/*.test.ts', 'packages/jobs/src/{collect,publish,fixture-state}.ts', 'packages/{interviewer,newsletter,assistant}/src/fakes.ts'],
      thresholds: { branches: 90 },
    },
  },
})
