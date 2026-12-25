# Run your own copy

You need a GitHub account. No server, key or payment is needed. Most of the time is waiting.

1. **Fork** the [repository](https://github.com/lohit-swarna/prologue) with the Fork button. A public fork can use GitHub Pages for free.
2. **Turn on Actions.** Open the **Actions** tab and accept. GitHub turns workflows off in new forks. Then open **Collect jobs** and choose **Enable workflow**, because scheduled ones need it separately.
3. **Turn on Pages.** In **Settings > Pages**, set **Source** to **GitHub Actions**.
4. **Collect jobs.** In **Actions > Collect jobs**, choose **Run workflow**. This also publishes the site.
5. **Open it** at `https://YOUR-NAME.github.io/prologue/`. Use the same capital letters as the repository's name.

**Make it yours**

| What | Where |
|---|---|
| Name and links | `brand.config.ts` |
| Companies | `packages/jobs/sources.yaml` ([guide](add-a-company.md)) |
| Interview questions | `packages/role-packs/src/packs` ([guide](add-a-role-pack.md)) |
| Your own domain | **Settings > Pages > Custom domain**, then a repository variable `SITE_URL` such as `https://jobs.example.org/` |

**Good to know**
- GitHub pauses scheduled runs in a repository that has had no activity for 60 days. Open **Actions** and enable them again.
- The licence is [AGPL-3.0](../LICENSE). If you change the code and let people use it, you must offer them your source. Keep `repoUrl` in `brand.config.ts` pointing at it.
- These steps have not yet been tested from a clean fork.
