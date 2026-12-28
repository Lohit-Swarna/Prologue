# 12. A resume first, and nothing else in the way

Date: 2026-12-28

## Decision

- **The first screen asks for one thing: a resume.** Beside it is only a small link to browse all jobs. The four-step form became one screen of what was found, where anything can be changed.
- **Then come the jobs that fit, ten at a time,** newest first, each with one line on why. Good fits come before those worth a try. When none fits, the page says so and shows the nearest. An internship is never shown as near to someone experienced.
- **All jobs moved to `/jobs/`.** It is drawn ahead of time with real jobs, as the first page was before. Older addresses with filters lead there.
- **A resume with a city also counts as open to remote work.** It is a chip that can be switched off. Otherwise most first jobs would be hidden from most students.
- **Three tabs: Jobs, Practice and Saved.** Settings is an icon.
- **Practice can be for one job.** It takes that job's level, kind of work and skills, and leaves the profile as it is.
- **The assistant, connections and jobs by email are put away until after 1.0.** One switch, `EXTRAS`, leaves out their pages, their links and the site's permission to reach Claude and GitHub. Staging keeps them, so their tests still run. Nothing that people saved is deleted.
- **Himalayas is the first source that lists many companies.** Company boards hold almost no jobs for students: on 2026-12-28, 6 of 954 tech jobs in India were internships or for freshers. Himalayas had 33 more. Its terms are in [job sources](../job-sources.md).

## How its terms are followed

- The apply button uses its address unchanged, and says where it leads. The page names Himalayas and links to it.
- Its jobs are not in job emails, and no job has `JobPosting` markup.
- Each country is read every six hours at most, three countries in one run, one request a second. Expired jobs are dropped.
- When a company's own board is read too, that one is used.

## What is not known

- Anyone can post on Himalayas, and some posts are unpaid or vague. The page says that the company is not checked, and never to pay for a job. Nothing here can tell a bad employer from a good one.
- Himalayas calls some jobs entry-level that ask for years of experience. What the post itself says wins.
- No student has tried this yet.
