# Changelog

The site is published from `main`, so everything here is live once it is merged. The first tagged release will be 1.0.0.

## Unreleased

- Only recent jobs: the last 3 days first, then up to 14 days back when there are fewer than 10. A Refresh button looks for new ones at once.
- The site starts with a resume, then shows the jobs that fit it, with one line on why. All jobs are one link away. Three tabs instead of six.
- Internships and first jobs from [Himalayas](https://himalayas.app), in 14 countries.
- Practise for one job, with its level and skills filled in.
- The assistant, connections and jobs by email are put away until after 1.0.
- An assistant on the visitor's own Claude key. It searches the real jobs, reads the profile, drafts and plans, and asks before it changes anything.
- A Connections page: Claude, Gmail, Outlook, Google Calendar, GitHub, skills, plugins and MCP servers. Reading mail is off until the site's owner registers with Google or Microsoft.
- A [security review](docs/decisions/0010-security-review.md) by the project itself, with the weak spots it found.
- Jobs by country. The site guesses the country from the device's clock, and anyone can change it. Jobs there come first, then remote jobs open to people anywhere. The profile, matching and job emails follow it.
- Optional jobs by email, weekly or daily, for people who confirm. Off until its owner adds a sending domain and a key.
- Optional AI interviewer with feedback, checked quotes and spending limits. Off until its owner adds a key.
- Optional ElevenLabs voices: recorded questions, and speech to text for adults who choose it. Off until its owner adds a key.
- Save an interview as PDF.
- Practice interviews for eight roles, by typing or by voice, with a self-review.
- Jobs from 183 companies on Greenhouse, Lever, Ashby and SmartRecruiters, collected about every 30 minutes.
- Profile, with CV reading in the browser, and job matching with reasons.
- Saved jobs and a private tracker. Everything can be downloaded or deleted.
- Light and dark.
- English, Hindi, Spanish, Portuguese (Brazil), French, German and Japanese. Interview questions are in English, and can be answered in any of these.
