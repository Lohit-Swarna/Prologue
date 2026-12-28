# Run your own copy

You need a GitHub account. No server, key or payment is needed. Most of the time is waiting.

1. **Fork** the [repository](https://github.com/lohit-swarna/prologue) with the Fork button. A public fork can use GitHub Pages for free.
2. **Turn on Actions.** Open the **Actions** tab and accept. GitHub turns workflows off in new forks. Then open **Collect jobs** and choose **Enable workflow**, because scheduled ones need it separately.
3. **Turn on Pages.** In **Settings > Pages**, set **Source** to **GitHub Actions**.
4. **Set the timer.** In **Settings > Environments**, make an environment named `job-timer`, tick **Wait timer**, enter `30` and save. Each collection then starts the next one 30 minutes later. Without it, you depend on GitHub's schedule, which may start late or never. To stop collecting, disable the **Collect jobs** workflow.
5. **Collect jobs.** In **Actions > Collect jobs**, choose **Run workflow**. This also publishes the site.
6. **Open it** at `https://YOUR-NAME.github.io/prologue/`. Use the same capital letters as the repository's name.

**Make it yours**

| What | Where |
|---|---|
| Name and links. Set `repoUrl` to your copy: the licence asks you to offer visitors the source of the version you run | `brand.config.ts` |
| Companies | `packages/jobs/sources.yaml` ([guide](add-a-company.md)) |
| Interview questions | `packages/role-packs/src/packs` ([guide](add-a-role-pack.md)) |
| Your own domain | **Settings > Pages > Custom domain**, then a repository variable `SITE_URL` such as `https://jobs.example.org/` |
| The assistant, connections and job emails, which are put away until after 1.0 | A repository variable `EXTRAS` with `true`, then run **Deploy** |
| Jobs from Himalayas. Its terms apply to your copy too: show them only on a site you run | The `himalayas` lines in `packages/jobs/sources.yaml` |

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

## Add jobs by email (optional)

This needs the Supabase project above (steps 1, 3 and 4, without the Claude key), a [Resend](https://resend.com) account, and a domain name you own. Resend's free plan sends 100 emails a day and 3,000 a month. [How it works and why](decisions/0008-email.md).

1. **Prove the domain is yours.** In Resend, under **Domains**, add a name used only for this, such as `jobs.your-domain.com`. Resend shows DNS records to copy to where you bought the domain: one for DKIM (a signature) and SPF (who may send). Leave open and click tracking **off**.
2. **Add DMARC**, which tells mail services to distrust fakes: a `TXT` record named `_dmarc.jobs.your-domain.com` with `v=DMARC1; p=none; rua=mailto:YOUR-ADDRESS`. After a few weeks without problems, change `none` to `quarantine`.
3. **Make a key** in Resend that may only send, and only from this domain.
4. **Give the function its settings.** In Supabase, under **Edge Functions > Secrets**, add:

   | Name | Value |
   |---|---|
   | `RESEND_API_KEY` | the key |
   | `MAIL_FROM` | such as `Prologue <jobs@jobs.your-domain.com>` |
   | `SITE_URL` | your site's full address, such as `https://your-name.github.io/prologue/` |
   | `NEWSLETTER_SECRET` | 32 or more random characters. If you change it, the links in emails already sent stop working, also those for leaving. |
   | `TIMER_KEY` | other random characters, 32 or more |
   | `EMAILS_PER_DAY` | optional, `100` if left out. Questions to confirm count too. |
   | `MAIL_POSTAL_ADDRESS` | optional. Some countries ask for one in every email. |

5. **Send it to Supabase** with **Actions > Deploy backend**.
6. **Hear about bounces and complaints.** In Resend, under **Webhooks**, add `https://YOUR-REFERENCE.supabase.co/functions/v1/newsletter?report` for `email.bounced` and `email.complained`. Save its signing secret in Supabase as `RESEND_WEBHOOK_SECRET`.
7. **Start the timer.** In Supabase, open **SQL Editor**, put in your own values, and run this once. It asks every hour whether an email is due.

   ```sql
   create extension if not exists pg_cron;
   create extension if not exists pg_net;
   select vault.create_secret('https://YOUR-REFERENCE.supabase.co/functions/v1/newsletter?send', 'newsletter_send_url');
   select vault.create_secret('YOUR TIMER_KEY', 'newsletter_timer_key');
   select cron.schedule('send-emails', '7 * * * *', $$
     select net.http_post(
       url := (select decrypted_secret from vault.decrypted_secrets where name = 'newsletter_send_url'),
       headers := jsonb_build_object('content-type', 'application/json', 'x-timer-key', (select decrypted_secret from vault.decrypted_secrets where name = 'newsletter_timer_key')),
       timeout_milliseconds := 120000)
   $$);
   ```

8. **Turn it on.** In GitHub, add the variable `EXTRAS` with `true`, and `NEWSLETTER_URL` with `https://YOUR-REFERENCE.supabase.co/functions/v1/newsletter`, and run **Deploy**. Join with your own address, and check that the email arrives, that it is not in spam, and that leaving works.

To turn it off, delete the variable and run **Deploy**, and run `select cron.unschedule('send-emails');`. Until then people still get emails.

## Let people allow the assistant to read their mail (optional)

This needs the variable `EXTRAS` with `true`. The assistant, drafts and calendar links work without the rest. It is needed only for searching and reading mail, which people must also allow themselves. The two ids are public, so they are *variables*, not secrets.

The return address is your site's address followed by `signed-in.html`, for example `https://you.github.io/Prologue/signed-in.html`. Add `staging/signed-in.html` too if you want it there.

**Gmail.** In Google Cloud, make a project, enable the **Gmail API**, and set up the consent screen with the scope `gmail.readonly`. Make an OAuth client of the type **Web application**, with the return address as an *authorised redirect URI*. Add its id as the variable `GOOGLE_CLIENT_ID`. Google calls this scope restricted: until it has verified your app, only test users you name can use it, and others are warned or stopped. Verification can take weeks.

**Outlook.** In the Microsoft Entra admin center, register an app for work, school and personal accounts. Add the return address under the platform **Single-page application**, and the delegated permission `Mail.Read`. Add its id as the variable `MICROSOFT_CLIENT_ID`.

Then run **Deploy**. To turn it off, delete the variables and run **Deploy** again. This has been tested with stand-ins for Google and Microsoft, not with real ones.

**Good to know**
- GitHub pauses scheduled runs in a repository that has had no activity for 60 days. Open **Actions** and enable them again.
- The licence is [AGPL-3.0](../LICENSE). If you change the code and let people use it, you must offer them your source. Keep `repoUrl` in `brand.config.ts` pointing at it.
- Supabase pauses a free project after about a week without use, and sends its owner an email. The site then offers the guided interview.
- These steps have not yet been tested from a clean fork.
