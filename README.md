# Prologue

A free, open-source site for people looking for work in tech. It shows real jobs from company job
boards, newest first, and keeps everything personal in your browser. There is no company side.

![Home page](docs/design/home.png)

**Live:** [production](https://lohit-swarna.github.io/Prologue/) and [staging](https://lohit-swarna.github.io/Prologue/staging/)

**Works now:** jobs, search and filters, CV reading in your browser, matching with reasons,
practice interviews by typing or voice, a private tracker, light and dark themes, English and Hindi.
**Not built yet:** AI interviews and email. See the [roadmap](docs/ROADMAP.md),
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

## Deploy

In the repository, set **Settings > Pages > Source** to **GitHub Actions**. A push to `main` or
`staging` then publishes both.

## Licence

[AGPL-3.0-only](LICENSE)
