# Prologue

A free, open-source site for people looking for work in tech. Upload your resume, and see the newest real jobs that
fit it, with the reason for each. Your resume never leaves your browser. There is no company side.

![Jobs that fit an example resume](docs/design/home.png)

**Live:** [production](https://lohit-swarna.github.io/Prologue/) and [staging](https://lohit-swarna.github.io/Prologue/staging/)

**Works now:** resume reading in your browser, jobs that fit with reasons, search and filters over all jobs,
practice interviews by typing or voice, also for one job, a private tracker, light and dark themes, and seven languages:
English, Hindi, Spanish, Portuguese, French, German and Japanese.

**Built, but off on the live site:** an AI interviewer with feedback, for people who [add their own key](docs/self-hosting.md). Its judgement is [not measured yet](docs/evals.md).
**Built, and put away until after 1.0:** an [assistant](docs/decisions/0011-assistant.md) on your own Claude key, connections, and [jobs by email](docs/decisions/0008-email.md). Staging has them. See the [roadmap](docs/ROADMAP.md),
[product spec](docs/product-spec.md), [design](docs/design.md), [job sources](docs/job-sources.md) and
[how to add a company](docs/add-a-company.md) or [interview questions](docs/add-a-role-pack.md).

## Run it

Needs Node 22.22 or later, and pnpm 10.

```sh
git clone https://github.com/lohit-swarna/prologue && cd prologue
pnpm install
pnpm dev
```

A fresh copy has no jobs. To collect them (about a minute), and use them in any build:

```sh
node packages/jobs/src/collect.ts state
JOBS_STATE=$PWD/state pnpm build
```

`pnpm run site && pnpm serve` builds production and staging together and serves them as Pages would.

## How it works

```mermaid
flowchart LR
  boards[Company job boards<br>and Himalayas] -->|every 30 minutes| collect[Collect jobs<br>GitHub Actions]
  collect --> data[(data branch)]
  data --> build[Build and test<br>GitHub Actions]
  packs[Interview questions] --> build
  model[Speech model] --> build
  build --> pages[GitHub Pages]
  pages --> browser[Your browser]
  browser --- private[(CV facts, answers,<br>saved jobs: only here)]
```

The live site has no server. The optional AI interview adds one function and a small database at Supabase. Reasons for each choice are in [`docs/decisions`](docs/decisions).

## Deploy

In the repository, set **Settings > Pages > Source** to **GitHub Actions**. A push to `main` or
`staging` then publishes both. To run your own copy, see [self-hosting](docs/self-hosting.md).

## Help

[Contributing](CONTRIBUTING.md), [code of conduct](CODE_OF_CONDUCT.md), [security](SECURITY.md), [changelog](CHANGELOG.md) and [legal notes](docs/legal-notes.md).

## Licence

[AGPL-3.0-only](LICENSE)
