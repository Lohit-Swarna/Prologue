# Product spec

Prologue is a free, open-source site for people looking for work in tech. It shows real
jobs newest first, matches them to a person's stack, and offers one practice interview
with a clear report. There is no company side: nothing here is shown to an employer.

Assumptions are marked **[A1]**, **[A2]** and so on, and listed at the end.

## The journey

1. **Arrive.** One promise, then current jobs on the same page. No sign-up, popup or gate.
2. **Browse.** Latest first. Filters live in the URL. "Best match" is an explicit choice.
3. **Set up.** Add a CV or tap known technologies, then answer one question at a time:
   career stage, target role, stack, locations and remote preference. The profile stays
   visible and editable beside the conversation, or in a pull-up sheet on a phone.
4. **See matches.** Each job names the matching and missing skills.
5. **Track.** Save, hide or mark as applied. "Apply on company site" opens the original page.
6. **Practise.** An interview of about 20 minutes, or a 7-minute version, by voice or typing.
7. **Reflect.** The AI version gives a report with checked quotes. The guided version gives
   a rubric and self-review, never levels.
8. **Return.** New jobs since the last visit are marked. An inline card may offer email.

## Where data lives

| Data | Place | Leaves the browser? |
|---|---|---|
| CV file and its text | Memory, then IndexedDB | No |
| Profile, tracker, interviews, reports | IndexedDB | Only interview steps, in the AI version, after disclosure |
| Filters | URL | They contain no personal data |
| Theme and language | localStorage | No |
| Newsletter preferences | Database | Yes, after the person submits the form |

Keys and database names start with `prologue:<environment>:`, because every site on the
same github.io account shares one browser origin.

## State machines

### Set-up

| State | Event | Next |
|---|---|---|
| start | choose CV | readingCv |
| start | choose technologies | stage |
| readingCv | text extracted | stage |
| readingCv | scanned, encrypted, empty, too large or wrong type | cvProblem |
| cvProblem | try another file | readingCv |
| cvProblem | type it instead | stage |
| stage | answered | role |
| role | answered | stack |
| stack | answered | places |
| places | answered | ready |
| any | edit a profile field | same state, profile updated |

Every transition is saved, so a refresh returns to the same state.

### Interview

| State | Event | Next |
|---|---|---|
| answering | answer sent, evidence missing, fewer than 2 follow-ups, time left | answering (follow-up) |
| answering | answer sent or skipped, questions and time left | answering (next question) |
| answering | last question done, "Finish now", or hard stop | review |
| answering | pause, another page opened, or nothing heard from the page for 45 seconds | paused |
| paused | continue | answering |
| paused | "Finish now" | review |

- The set-up page comes before the interview. It says where answers stay and offers a microphone test.
- The machine owns time, coverage and transitions. In the AI version, a model may only phrase a question.
- In the AI version, a failed, late or invalid response is replaced by the prepared question.
- The short version asks at most one follow-up for each question.
- Paused time does not count towards the target or the 30-minute hard stop. **[A1]**
- Extra time multiplies the target and the hard stop by 1.5. **[A2]**

### Report

`pending -> scoring -> verifyingQuotes -> ready`. If a quote is not an exact substring of
the person's words, `verifyingQuotes -> scoring` happens once. A second failure marks that
skill "Not enough evidence". If the service is unavailable, the guided self-review is used.

### Job, as collected

`new -> live -> removed`. A job is removed once a **successful** fetch no longer lists it.
A failed fetch changes nothing. Three days of failures open one GitHub issue.

### Tracker

`none -> saved -> applied -> interviewing -> offer -> closed`. A person may move a job to
any state at any time. Hidden is a separate flag, so unhiding keeps the state. **[A3]**

### Newsletter subscriber

`none -> unconfirmed -> active -> deleted`. Unconfirmed rows are deleted after 7 days. An
unsubscribe, hard bounce or complaint deletes the row and keeps a hashed suppression entry.

### Newsletter card

`waiting -> shown -> submitted`, or `shown -> snoozed (30 days) -> shown -> gone`.

## Assumptions

- **A1.** Pausing stops the clock. Otherwise a dropped connection would punish the person.
- **A2.** Extra time means 1.5 times. It is offered to everyone without asking why.
- **A3.** Hidden and tracker state are independent.
- **A4.** Remote jobs limited to a country other than the visitor's are not in the default list. They are one
  choice away, under "Remote, any country".
- **A5.** Career stage is inferred from title and stated years. When neither is clear, the
  site says "Stage not stated" and does not guess.
- **A6.** Dates the source calls "updated" are not treated as "posted".
- **A7.** "New since your last visit" compares first-seen time with the previous visit.
  On a first visit nothing is marked.
- **A8.** Hindi, Spanish, Portuguese, French, German and Japanese cover the interface. Job posts stay in their original language, and the
  interview questions are in English. The page says so, and people can answer in their language.
- **A9.** With no backend configured, the newsletter is absent and only the guided
  interview is offered.
