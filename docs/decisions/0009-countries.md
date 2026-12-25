# 9. Jobs for the country someone is in

Date: 2026-12-25

The site had seven languages, but showed everyone jobs in India. A translated page with jobs in another
country helps nobody, so the list now follows the visitor's country.

- **The first guess is the device's time zone.** It needs no permission, no network request and no address
  lookup, and it never leaves the browser. The language says little: Spanish is spoken in many countries.
  Countries can share a clock, so the choice is the first control under the search box.
- **The list:** jobs in that country, latest first, then remote jobs open to people anywhere. "Remote - US" is
  a job in the United States. "Remote, Europe" is in every European country the site knows.
- **Few jobs:** under 25 jobs in a country, the page says how many it knows, and offers remote jobs anywhere.
- **Files:** one list per country, so a visitor loads their own and not the whole world's. "Remote, any country"
  and "Everywhere" load the full list.
- **The page is drawn beforehand with jobs in India,** because one file serves everyone. `boot.js` hides that
  list elsewhere until the right one has loaded, so nobody sees jobs from the wrong country first.
- **Places are read once, when jobs are collected.** A named country wins over a city, because there is a Dublin
  in California. Regions count for remote work only. `home` in `sources.yaml` covers companies that name no place.
- **Titles in the site's languages** are put into English words before the rules read them.
- **Companies:** 67 were added, chosen because their boards had tech jobs in Japan, Europe or Latin America.
  SmartRecruiters companies are now read for every country.

## What it changed

Tech jobs on 25 December 2026, without repeats, both counted by the new rules. In brackets, jobs for people with
under three years.

| | Before | After |
|---|---|---|
| India | 882 (53) | 909 (56) |
| Germany | 84 (4) | 390 (17) |
| France | 65 (3) | 300 (15) |
| Brazil | 18 (1) | 283 (12) |
| Spain | 85 (5) | 280 (13) |
| Japan | 40 (0) | 185 (28) |
| Mexico | 15 (1) | 124 (6) |
| Open to people anywhere | 9 | 59 |

Laboratory jobs, which "scientist" had let in, no longer count as tech.

## What is weak

- Most Japanese and Latin American employers use job boards the site cannot read, so these lists are far from complete.
- The accuracy measured in [0002](0002-jobs.md) is for posts in English. Other languages were only checked by eye.
- A post that says only "Remote" counts as open to everyone. Some companies mean one country and do not say so.
- Skills are found by name, so Japanese posts that spell a skill in katakana can miss it.
