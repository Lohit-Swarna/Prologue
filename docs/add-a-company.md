# Add a company's jobs

You need a GitHub account, and no programming.

1. **Find the job board.** Open the company's careers page and click any job. Look at the address:

   | Address contains | Platform | Board |
   |---|---|---|
   | `job-boards.greenhouse.io/NAME` or `boards.greenhouse.io/NAME` | `greenhouse` | `NAME` |
   | `jobs.lever.co/NAME` | `lever` | `NAME` |
   | `jobs.ashbyhq.com/NAME` | `ashby` | `NAME` |
   | `jobs.smartrecruiters.com/NAME` or `careers.smartrecruiters.com/NAME` | `smartrecruiters` | `NAME`, with the same capital letters |

   Any other address is not supported. Please do not add sites that need scraping.
2. **Check that it has jobs.** Open the matching address, with your board name. You should see job titles:
   - `https://boards-api.greenhouse.io/v1/boards/NAME/jobs`
   - `https://api.lever.co/v0/postings/NAME?mode=json`
   - `https://api.ashbyhq.com/posting-api/job-board/NAME`
   - `https://api.smartrecruiters.com/v1/companies/NAME/postings`. A wrong name shows `"totalFound":0`, not an error.
3. **Add one line** to [`packages/jobs/sources.yaml`](../packages/jobs/sources.yaml), using the pencil button on GitHub, with today's date:

   ```yaml
   - { name: Acme, platform: lever, board: acme, checked: 2026-12-25 }
   ```
   If the jobs name no place, and the company hires in one country only, add it too: `home: jp`.
4. **Propose the change.** GitHub opens a pull request and checks the file for you.

Please add employers only, not staffing agencies or job aggregators. Himalayas is the one exception, because its terms allow it.
A company that wants to be removed can open an issue, and its line will be deleted.
