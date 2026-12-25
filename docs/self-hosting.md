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

## Add the AI interview (optional)

The site is complete without this. It needs a [Supabase](https://supabase.com) account (the free plan is enough) and a [Claude API key](https://platform.claude.com/settings/keys), which costs money. By default it spends at most $2 a day. **Put keys only in the settings named here, never in a file.**

1. **Make a Supabase project.** Its reference is the part of its address before `.supabase.co`.
2. **Give the function its settings.** In Supabase, under **Edge Functions > Secrets**, add:

   | Name | Value |
   |---|---|
   | `ANTHROPIC_API_KEY` | your Claude key |
   | `SITE_ORIGIN` | your site's address, such as `https://your-name.github.io` |
   | `DAILY_LIMIT_USD` | optional, `2` if left out |
   | `INTERVIEWS_PER_DAY` | optional, for each visitor, `3` if left out |

3. **Make an access token** in [Supabase's account settings](https://supabase.com/dashboard/account/tokens), for this project only. Allow it to read and write **Database** and **Edge Functions**, and to read **Project settings** and **Database pooling config**.
4. **Tell GitHub.** In **Settings > Secrets and variables > Actions**, add the *secret* `SUPABASE_ACCESS_TOKEN` and the *variable* `SUPABASE_PROJECT` with the project's reference.
5. **Send it to Supabase.** In **Actions > Deploy backend**, choose **Run workflow**.
6. **Measure it** with `pnpm eval` ([what it does](evals.md)), and decide whether you trust it.
7. **Turn it on.** Add the variable `INTERVIEW_URL` with `https://YOUR-REFERENCE.supabase.co/functions/v1/interview`, then run **Deploy**. To turn it off, delete the variable and run **Deploy** again.

Also set a monthly limit in the Claude Console, as a second lock.

## Add ElevenLabs voices (optional)

Both parts need an [ElevenLabs](https://elevenlabs.io) account and a key, and cost money beyond its free allowance. [What they do and why](decisions/0007-elevenlabs.md).

**Recorded questions** need no backend.

1. Choose a voice in ElevenLabs and copy its ID.
2. On your computer, set `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID`. `pnpm record --dry` says how many characters there are, and `pnpm record` makes the files. Add `--skills` for every question about every skill, which is about fifteen times as much.
3. Listen to a few, then commit `apps/web/public/voice`.

**Speech to text** needs the AI interview's backend, above.

1. In your ElevenLabs account, open **Terms and Privacy > Data use** and turn training off. Your visitors' voices would otherwise be used for it.
2. In Supabase, add the secret `ELEVENLABS_API_KEY`. Give the key access to speech to text only, and a monthly limit. `ELEVENLABS_BASE_URL` can name one of their regions.
3. In GitHub, add the variable `ONLINE_VOICE` with `true`, and run **Deploy**.

**Good to know**
- GitHub pauses scheduled runs in a repository that has had no activity for 60 days. Open **Actions** and enable them again.
- The licence is [AGPL-3.0](../LICENSE). If you change the code and let people use it, you must offer them your source. Keep `repoUrl` in `brand.config.ts` pointing at it.
- Supabase pauses a free project after about a week without use, and sends its owner an email. The site then offers the guided interview.
- These steps have not yet been tested from a clean fork.
