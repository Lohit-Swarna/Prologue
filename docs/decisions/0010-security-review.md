# 10. Security review before 1.0

Date: 2026-12-25

The project reviewed itself by reading the code and running the checks named here. Nobody outside it has looked.

## What is protected, and how

| What could go wrong | What stops it | Checked by |
|---|---|---|
| A CV or answer leaves the browser | The page may only connect to its own address, to Claude and GitHub, and to what its owner sets: a backend, or mail sign-in. Nothing goes to Claude or GitHub before someone connects them, see [11](0011-assistant.md) | Reading the content security policy of a built site |
| A job post or loaded file runs code | Text is shown as text. No raw HTML and no `eval`. Scripts from the site only. Links to jobs must be `https` | Search of the code, tests |
| Someone changes what gets published | Actions are fixed to exact commits. Each job gets only the permissions it needs. Pull requests get no secrets | Reading the workflows |
| A package with a known hole | `pnpm audit`, clean on this date | Run on this date |
| A secret in the repository | GitHub's secret scanning and push protection are on. No secrets were found in the history | Search of the history |
| The AI interviewer is made to do something else | Visitors cannot send a prompt. Answers are marked as data, and quotes are checked against what was said | Tests with a stand-in model |
| A big bill | Limits per visitor and per day, counted in the database before each request | Database tests |
| Email sent to someone who did not ask | A confirmation first, at most three a day to an address, and a daily limit | Database tests, a real database |
| Someone opens another person's subscription | Links are signed. The tables can only be reached with the secret key | Tests |

## Weak spots that remain

- **Shared address.** Every GitHub Pages site of one account shares one origin, so another site of the same owner could
  read what Prologue keeps in the browser. Keys are kept for one tab only, but a page of the same owner that is open
  during a mail sign-in could also hear its answer. A custom domain for this site alone solves it.
- **Framing.** GitHub Pages cannot send the header that stops other sites from showing this one inside theirs. There is
  no account to misuse, but someone could be tricked into a click, such as on "Delete everything", which asks twice.
- **Visitor limits** trust the `cf-connecting-ip` header. This has not been tried on a real Supabase project. If a visitor can
  forge it, they get past their own limit, but not past the daily one. Try it before turning a backend on: send
  more requests than one visitor may make, each with another value in that header, and see that they are refused.
- **The AI interviewer has not been attacked with a real model,** only with a stand-in.
- **Shared computers.** What the browser keeps is not encrypted. Anyone who uses the same browser can read it.
- **`main` is not protected,** so its owner can push to it without the checks.

## Running a copy

A clean copy was installed and built for another address, without jobs, keys or a server. Eight of its pages, in two
languages, opened in a browser and worked. The list said that no jobs are published yet. The same steps in a
real fork, in another GitHub account, have not been tried.
