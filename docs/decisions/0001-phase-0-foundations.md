# 1. Phase 0 foundations

Date: 2026-12-25

- **TypeScript 6.0, not 7.1.** The current typescript-eslint (8.77) supports TypeScript below 6.1.
- **Language is in the path** (`/hi/`), so Hindi pages can be prerendered, shared and indexed.
- **Weight-only Anek fonts.** The width axis made Devanagari 726 KB; weight-only is 258 KB, and
  the browser fetches it only when a page contains Devanagari.
- **Staging deep links.** Pages has one root `404.html`. On an unknown staging path it redirects
  to `staging/app.html?p=<path>`, and the staging app restores the address. App routes return
  HTTP 404 with a working page, which is how Pages works. Public pages return 200.
- **`dist` is never committed.** `scripts/build-site.mjs` builds both environments into one folder,
  and `scripts/pages-server.mjs` serves it under the subpath with Pages' rules, for tests.
- **Full test run before every deploy.** The deploy workflow calls the CI workflow first. It tests
  the pushed branch; the other branch was tested when it was pushed.
- **The deploy works out its own address.** Pages paths are case-sensitive. The repository is named
  `Prologue`, so the first deploy, built for `/prologue/`, published pages whose files all returned
  404. The address now comes from the repository name, or from a `SITE_URL` repository variable for a
  custom domain. Each deploy then loads the live pages and their files, and fails if any is missing.
