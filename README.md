# Prologue

A free, open-source site for people looking for work in tech. The plan: real jobs, latest
first, matched to your stack in your browser, with a practice interview. There is no company side.

**Status:** early. The site shell, themes, English and Hindi work. It does not collect jobs yet.
See the [product spec](docs/product-spec.md) and [design](docs/design.md).

## Run it

Needs Node 22.22 or later, and pnpm 10.

```sh
git clone https://github.com/lohit-swarna/prologue && cd prologue
pnpm install
pnpm dev
```

`pnpm run site && pnpm serve` builds production and staging together and serves them as Pages would.

## Deploy

In the repository, set **Settings > Pages > Source** to **GitHub Actions**. A push to `main` or
`staging` then publishes both.

## Licence

[AGPL-3.0-only](LICENSE)
