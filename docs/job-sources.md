# Job sources, tested 2026-12-25 and 2026-12-28

Each source was called for real, without a key. Counts are from that day and will change.

| Source | Tested with | Result | Date field | Decision |
|---|---|---|---|---|
| Greenhouse job board API | `groww` | 200, 8 jobs, all in India | `first_published` (also `updated_at`, which is not a posting date) | Use, carefully |
| Lever postings API | `cred` | 200, 15 jobs, 14 in India | `createdAt`, in milliseconds. Creation is not proven to be publication | Use, carefully |
| Ashby job posting API | `openai` | 200, 878 jobs, 11 in India. Pay ranges where published. 15 MB response | `publishedAt` | Use, carefully |
| SmartRecruiters Posting API | 15 companies | 200. Details need one more request for each job | `releasedDate` | Use, carefully |
| Himalayas API | 551 entry-level jobs and 177 internships in India | 200, 33 of them tech and for students or freshers | `pubDate`, in seconds. It is the last change, not the first posting | Use, on its terms |
| Remotive API | whole feed | 200, only 12 jobs, none mentioning India | `publication_date` | Allowed with conditions. Low value: optional |
| Arbeitnow API | page 1 | 200, 300 jobs, 1 mentioning India, mostly Germany | `created_at`, in seconds | **Do not use** |

The first Greenhouse test, `postman`, returned 404: that board no longer exists under that name.

## What the terms say

**Remotive** ([page](https://remotive.com/remote-jobs/api), and the notice in each response).
Access is given "so that developers can share our jobs further". It requires a link back to the
Remotive URL and naming Remotive as the source, advises at most 4 requests a day, and delays jobs by
24 hours. It forbids sending jobs on to sites such as LinkedIn Jobs or Google Jobs. It also says that
"displaying our jobs in order to collect signups/email addresses to show a listing" is a breach.
So if Remotive is used, its jobs stay out of the newsletter, and no `JobPosting` markup is
published for them.

**Arbeitnow** ([terms](https://www.arbeitnow.com/terms), [API post](https://www.arbeitnow.com/blog/job-board-api)).
The API post calls the API free and asks commercial users to pay. The site terms allow only
"personal, non-commercial transitory viewing" and exclude "any public display (commercial or
non-commercial)". The two conflict, so it is not used without written permission.

**Greenhouse** ([docs](https://docs.greenhouse.io/job-board.html), read 2026-12-25). Only submitting an
application needs authentication. "Requests may be rate limited for security and traffic reasons."

**Ashby** ([docs](https://developers.ashbyhq.com/docs/public-job-posting-api), read 2026-12-25). It returns
"all currently published Job Postings for your organization", for people who "host your own careers
page". `publishedAt` is when the job was **last** published, so a republished job looks new.
First-seen time is kept as a check on that.

**Open question.** These docs are written for employers building their own careers page.
They neither permit nor forbid a third party listing the jobs. That is not the same as permission.
To stay careful, the site will store only facts and a short extract, link to the original job,
name the source, keep requests low, and remove a company on request.

**Lever** ([postings-api](https://github.com/lever/postings-api), read 2026-12-25). "This API is designed to
help you create a job site", and "all job postings in the `published` state are publicly viewable".
It advises sending applicants to Lever's own form, which this site does. `createdAt` is returned
but not documented. Third-party listing is neither permitted nor forbidden, as above.

**SmartRecruiters** ([docs](https://developers.smartrecruiters.com/docs/posting-api), checked 2026-12-25
through a search engine's quotes, because that site could not be opened from the build machine).
The Posting API gives access to jobs "previously made public", and is listed as public data that needs no
authentication. Limits: 10 requests a second and 8 at once. No rule about third-party listing was
found, for or against. Tested with 15 companies. Bosch was left out, because most of its engineering
jobs are for vehicles and machines, and LinkedIn's own board to keep clear of LinkedIn altogether.

**Himalayas** ([terms 113](https://himalayas.app/terms), [API](https://himalayas.app/api), read 2026-12-28). It allows showing
its jobs "on your own job board, website or app", without asking first. Its conditions: every apply button uses the
address it supplies, a visible link names it as the source, the jobs are not passed on to other boards, search engines or
`JobPosting` markup, data is cached, and expired jobs are removed. [Decision 12](decisions/0012-resume-first.md) says how each is followed.
Only internships and entry-level jobs are read, for 14 countries.

**Adzuna** ([terms](https://developer.adzuna.com/docs/terms_of_service), read 2026-12-28). Not used yet. It allows public
listings that carry its label and links, needs a free key, and gives no full descriptions. Whether it covers India was not confirmed.

**The Muse** could not be read: its site refused the request.

**Workable** has a public list (`apply.workable.com/api/v1/widget/accounts/NAME`). It is not used:
of 68 employers that answered, one had jobs in India and none were tech.
**Recruitee** is not used: its documentation asks for a token from the employer.

## Companies with live jobs in India on 2026-12-25

64 boards, 1561 jobs located in India, counting **all** roles, not only tech.
The starting list needs 40. Boards run by staffing agencies or aggregators (such as `jobgether`)
need a decision before they are included.

| Platform | Board | All jobs | In India |
|---|---|---|---|
| ashby | `sarvam` | 47 | 46 |
| ashby | `signoz` | 17 | 16 |
| ashby | `airwallex` | 526 | 15 |
| ashby | `plane` | 37 | 14 |
| ashby | `openai` | 878 | 11 |
| ashby | `kong` | 138 | 11 |
| ashby | `snowflake` | 399 | 10 |
| ashby | `elevenlabs` | 66 | 6 |
| ashby | `harvey` | 329 | 6 |
| ashby | `atlan` | 6 | 5 |
| ashby | `redis` | 26 | 2 |
| ashby | `notion` | 174 | 1 |
| ashby | `zapier` | 2 | 1 |
| greenhouse | `okta` | 314 | 89 |
| greenhouse | `mongodb` | 441 | 86 |
| greenhouse | `zscaler` | 320 | 74 |
| greenhouse | `purestorage` | 454 | 63 |
| greenhouse | `databricks` | 719 | 49 |
| greenhouse | `sigmoid` | 48 | 44 |
| greenhouse | `stripe` | 721 | 42 |
| greenhouse | `rubrik` | 234 | 40 |
| greenhouse | `coupang` | 667 | 37 |
| greenhouse | `inmobi` | 55 | 31 |
| greenhouse | `highradius` | 61 | 31 |
| greenhouse | `gitlab` | 246 | 18 |
| greenhouse | `razorpaysoftwareprivatelimited` | 20 | 18 |
| greenhouse | `hackerrank` | 30 | 17 |
| greenhouse | `netskope` | 132 | 15 |
| greenhouse | `imc` | 141 | 14 |
| greenhouse | `towerresearchcapital` | 89 | 12 |
| greenhouse | `twilio` | 111 | 10 |
| greenhouse | `sumologic` | 26 | 10 |
| greenhouse | `elastic` | 316 | 9 |
| greenhouse | `groww` | 8 | 8 |
| greenhouse | `toast` | 307 | 8 |
| greenhouse | `turing` | 31 | 8 |
| greenhouse | `commvault` | 52 | 8 |
| greenhouse | `datadog` | 375 | 6 |
| greenhouse | `druva` | 17 | 6 |
| greenhouse | `samsara` | 308 | 6 |
| greenhouse | `coinbase` | 214 | 5 |
| greenhouse | `yugabyte` | 21 | 5 |
| greenhouse | `roku` | 93 | 4 |
| greenhouse | `newrelic` | 34 | 4 |
| greenhouse | `observeai` | 6 | 3 |
| greenhouse | `jumptrading` | 57 | 3 |
| greenhouse | `airbnb` | 198 | 2 |
| greenhouse | `figma` | 152 | 2 |
| lever | `paytm` | 188 | 184 |
| lever | `jobgether` | 3000 | 176 |
| lever | `meesho` | 63 | 63 |
| lever | `weloglobal` | 419 | 42 |
| lever | `veeva` | 869 | 26 |
| lever | `zeta` | 31 | 25 |
| lever | `jumpcloud` | 29 | 17 |
| lever | `mindtickle` | 17 | 16 |
| lever | `levelai` | 19 | 16 |
| lever | `cred` | 15 | 14 |
| lever | `nium` | 40 | 14 |
| lever | `fampay` | 9 | 9 |
| lever | `coupa` | 41 | 9 |
| lever | `egen` | 22 | 8 |
| lever | `netomi` | 19 | 7 |
| lever | `sonatype` | 17 | 4 |
