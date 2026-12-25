# 7. Voice with ElevenLabs

2026-12-25. Accepted. Facts checked that day in their [models](https://elevenlabs.io/docs/overview/models), [API](https://elevenlabs.io/docs/api-reference/speech-to-text/convert), [prices](https://elevenlabs.io/pricing/api), [privacy policy](https://elevenlabs.io/privacy-policy) and [terms](https://elevenlabs.io/terms-of-use).

**Reading questions aloud: recorded once, ahead of time.** `pnpm record` makes an MP3 of each prepared question and follow-up with Eleven v4, and the site serves them as its own files.
- Playing one sends nothing about the visitor to anyone, needs no server and costs nothing.
- The 95 main texts have 8,011 characters, about $0.65 at $0.08 for 1,000. All questions about all 110 skills add about 115,000, or $9.20, so they are recorded only when asked for.
- A text without a recording is read by the device's own voice. So are follow-ups an AI has worded, because the words are new each time. An interview can therefore have two voices.
- A file's name comes from its text, so a changed question is never read with its old words.

**Speech to text: an extra choice, never the default.** Scribe v3 through our function, at $0.20 an hour.
- On the device stays first, because then no sound leaves it. ElevenLabs saves a 48 MB download.
- **Only for adults.** ElevenLabs does not accept voices of people under 18, and many visitors are students. So each interview asks the person to confirm their age and agree. We cannot check the age.
- **ElevenLabs may keep the sound and train on it**, unless the account's owner turns that off under *Terms and Privacy > Data use*. Keeping nothing is offered only to its enterprise customers (`ELEVENLABS_ZERO_RETENTION`). The page says this before anyone agrees.
- The key stays in the function. A recording needs a signed session, is at most 30 seconds, and counts against the same daily limit in dollars. There are at most 300 for each interview.
- The function passes the sound on and stores nothing. Errors are logged by number only.
- If ElevenLabs fails, the sound waits in the browser. The person can try again or change to their device.

**Not used:** their real-time and agent models. They would send sound all the time and let another model run the interview, whose rules are ours.

**Limits:** it has been tested with stand-ins for ElevenLabs, and not yet with the real service. Whether Scribe hears better than the model on the device has not been measured here.
