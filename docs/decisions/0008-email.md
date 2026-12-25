# 8. Jobs by email

2026-12-25. Accepted. Facts checked that day: Resend's [idempotency keys](https://resend.com/docs/dashboard/emails/idempotency-keys) and [prices](https://resend.com/pricing) by search, its official Node package, and Supabase's guide to [scheduled functions](https://supabase.com/docs/guides/functions/schedule-functions).

**One function, `newsletter`,** answers the site, the timer, mail programs and Resend. `packages/newsletter` holds the rules behind the interfaces `Newsletter`, `Subscribers` and `Mailer`, so another database or mail service is one file. It picks jobs with the same `matchJob` as the site.

**Joining takes two steps.** The site sends an address, and the person says yes from their inbox.
- The link in the email opens a page with a button. Some mail programs open every link to check it, and that must not count as a yes.
- The answer to the site is the same whether or not an address is known, so nobody can find out who gets emails. A known address gets an email that says so, and its choices are not changed.
- Against abuse: a small puzzle, five questions a day from one visitor, three a day to one address, and a daily limit on all emails.

**Links carry a signed token** instead of a password. It works for two years. On the site it stands after `#`, which browsers never send to a server, and it is taken out of the address bar.
- The link to leave works at once, because leaving should take one click. The price: a mail program that opens links and runs their scripts could take someone off the list.
- Mail programs' own button sends a `POST` as RFC 8058 describes. Opening that address does nothing but show the page.

**An email goes out once.** The jobs are written down before sending. If sending fails, a later run sends the same jobs with the same key, and Resend refuses a second one for 24 hours. After 20 hours the email is dropped, because we prefer a missed email to a double one. Its jobs are not sent again.

**What is kept:** address, choices, time and version of the consent, and the jobs sent in the last 90 days. After leaving, a keyed hash. No browser role can read the tables. Logs name a step and a kind of error, never an address. Emails have no tracking pixels.

**A `422` from Resend does not remove anybody.** It could also mean a wrong setting, and would then empty the list. Only signed reports of permanent bounces and complaints do.

**Limits:** tested with stand-ins for Resend, and with a real PostgreSQL and Deno. Not yet tested: a real email, how mail programs show it, Supabase's timer, and Resend's real reports. With 40 emails an hour and 100 a day, it suits a few hundred weekly readers.
