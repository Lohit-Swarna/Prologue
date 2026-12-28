# Legal notes

These are open questions, not legal advice. **The project does not claim to comply with any law.** Anyone who runs a copy should ask someone qualified where they live. Checked on 25 December 2026.

## Job listings

- Greenhouse, Lever, Ashby and SmartRecruiters publish these jobs through public addresses. Their documents neither allow nor forbid a site like this one to list them. See [what each says](job-sources.md).
- Himalayas allows its jobs to be shown on conditions, such as keeping its apply links and naming it. See [how they are followed](decisions/0012-resume-first.md).
- *Open:* does showing a title, place, pay, skills and a short extract, with a link to the original, need permission from the employer?
- What we do meanwhile: facts and a short extract only, a link to the original, few requests, and removal when a company asks.

## Personal data

On the live site, nothing a person enters reaches us. Their profile, CV facts, answers and saved jobs are kept in their own browser. Speech becomes text on their device.

GitHub hosts the site and sees visitors' internet addresses, as any host does. See [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

- **India.** The [Digital Personal Data Protection Rules, 2025](https://pib.gov.in/PressReleasePage.aspx?PRID=2190655) were notified in November 2025, with eighteen months for phased compliance, which would end around May 2027.
  *Open:* who is responsible for data in a browser that the site's makers never receive? What does the law ask about people under 18, since students may use this?
- **European Union.** [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj), above all Articles 2, 6 and 13.
  *Open:* is GitHub's handling of visitor addresses also this project's responsibility?

## Not built yet

**Email.** Built, and switched off. Consent is a separate, clear choice with a confirmation link. The time and the version of the words are kept. Leaving takes one click and deletes the row, except a keyed hash of the address. Before it is switched on, whoever runs it has to decide whether to give a postal address (`MAIL_POSTAL_ADDRESS`), and accept Supabase's and Resend's data processing terms.
  *Open:* what India's rules ask of a free newsletter, and how [EU Directive 2002/58/EC](https://eur-lex.europa.eu/eli/dir/2002/58/oj), Article 13, applies to it.

**AI interview.** Built, and off on the live site. Where it is on, answers go through a Supabase function to Anthropic, after the person is told and chooses it. Anthropic may keep them for up to 30 days. Our database keeps a daily count under a keyed hash of the internet address, and no answers. A count is removed when the next interview starts after it is a day old. The report is practice for the person and never reaches an employer.
  *Open:* what consent and which contracts with Supabase and Anthropic a person running it needs, above all for people under 18.
  *Open:* whether the [EU AI Act](https://eur-lex.europa.eu/eli/reg/2024/1689/oj) treats a practice tool that no employer sees differently from hiring tools.

**Online voice.** Built, and off on the live site. Where it is on, a person who chooses it sends their voice through a Supabase function to ElevenLabs, which may keep it, and may train on it unless the account's owner has turned that off. Its [terms](https://elevenlabs.io/terms-of-use) allow only adults, and free accounts only non-commercial use. People confirm that they are 18 or older, and nobody checks.
  *Open:* whether confirming an age by ticking a box is enough, and whether a voice sent this way counts as biometric data anywhere.
