# Contributing

Thank you for helping. You do not need to be a programmer.

**Without programming**
- [Add a company's jobs](docs/add-a-company.md)
- [Add interview questions](docs/add-a-role-pack.md)
- Report a wrong job, a confusing sentence or a bad translation as an [issue](https://github.com/lohit-swarna/prologue/issues/new/choose). Please leave out personal details, because issues are public.

**With code**

1. Fork the repository, then follow "Run it" in the [README](README.md).
2. For anything larger than a small fix, open an issue first, so that no work is wasted.
3. Before you open a pull request:

   ```sh
   pnpm lint && pnpm typecheck && pnpm test
   pnpm run site && pnpm run size
   pnpm --filter @prologue/web exec playwright install
   pnpm e2e
   ```
4. Use commit messages like `fix(jobs): …` or `feat(practice): …`.

**What we hold to**
- What a person writes, says or uploads stays in their browser. A change that sends it anywhere needs a decision in `docs/decisions` first.
- No trackers, accounts, invented numbers or buttons that do nothing.
- Text goes in both `en` and `hi` files. Write short, plain sentences.
- Every page works with a keyboard, on a 320-pixel screen, and without motion for those who ask for that.
- Never collect jobs from a site whose terms forbid it.

Your contribution is published under the project's licence, [AGPL-3.0-only](LICENSE).
