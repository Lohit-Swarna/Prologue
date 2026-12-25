# 4. Guided interview and voice

**The interview is a pure function.** `packages/core/src/interview.ts` takes a state and an event and gives the next state. The page saves each one, so a refresh continues at the same word. A gap of more than 45 seconds means the device slept or the page was closed, so it pauses and does not count the gap.

**Follow-ups use rules, not AI.** Simple word lists look for an example, the person's own part, a reason and a result, and ask for the first one missing. This misjudges some good answers, so a follow-up is worded as a question and never as criticism. The person reviews their own answers against a checklist, and gets no level or score.

**Questions are text files.** See [how to add a role pack](../add-a-role-pack.md).

**Speech becomes text in the browser.** Whisper tiny (OpenAI, Apache-2.0), 8-bit, runs in a worker with `@huggingface/transformers`. Words land in the same box as typing, so they can be corrected, and typing always works.

- **Served by us.** The build downloads the model, checks each file's hash and puts it on the site. Visitors' browsers contact no other company, and the content security policy stays `'self'`. If the download fails, the site is built without voice.
- **The size is shown first**, about 48 MB, once. People can speak while it loads, because sound waits in memory.
- **Processor only, not WebGPU.** The build with WebGPU is twice as large (27 MB against 14 MB before compression) and would need testing on many graphics chips. Look at this again if phones prove too slow.
- **Sound is cut at pauses** after 10 seconds, and at 28 seconds at the latest, because the model reads 30 at most. Silence is skipped, because the model invents words when it hears none.
- **The change to 16,000 samples a second needs a real filter.** With a plain average, the model heard "you are country" for "your country".
- **The browser's noise filter and echo cancelling are off.** With both on, a clean recording came out wrong in 6 of 6 runs. With only volume levelling on, 1 of 6. Noisy rooms were not compared.
- **Reading aloud** uses recordings when the site has them ([decision 7](0007-elevenlabs.md)), and otherwise only voices installed on the device, because some browsers send text to a server for the others.

## Known limits

- Voice has been tested with one recorded sentence. It has not been measured on a real phone, on Indian accents or in noise. In a 4-core cloud machine, 12 seconds of speech took about 3 seconds.
- Up to 28 seconds of speech that is not yet written down is lost if the page is refreshed.
- Safari's private windows forget the speech model at each reload, so it is downloaded again. Normal windows keep it.
- The follow-up rules read English only.
- The "done when" of this phase, a stranger finishing on a phone without help, needs a real person and has not been checked.
