# 5. AI interview

**The state machine still runs the interview.** It chooses each question, when to follow up and when to stop. The AI only puts a follow-up into words, and has 8 seconds. After that, or if its words are not one plain question, the prepared follow-up is asked. The whole interview works with the AI switched off half-way, and a browser test does exactly that.

**It is off unless someone sets it up.** Without `INTERVIEW_URL` at build time, the site shows nothing about AI and may connect only to itself. With it, one more address is allowed.

**The service accepts steps, not prompts.** `hello`, `start`, `phrase` and `judge` carry a question's id, the follow-up's kind and the answers. The question's text comes from our own files. Answers reach the model as data in JSON, with instructions to treat them so.

**Feedback has proof.** Each level has a written description for each role and career stage. The model must quote the person. Code checks that the quote is an exact copy, asks once more if not, and then says "Not enough evidence". The browser checks again before showing it. A stronger version that contains new numbers or technologies is left out.

**Names are taken out before the model sees an answer**, with schools, employers and contact details. This uses patterns, so it can miss some. The model is also told to ignore them, and never to judge accent, grammar, fluency or personality. How well this works is for [the evaluation](../evals.md) to measure.

**One answer is judged at a time**, so that people see progress, a failure loses one answer and not all, and no request comes near Supabase's time limit.

**Limits against abuse**
- A small puzzle in the browser instead of a CAPTCHA. It makes mass use slower without sending visitors to another company. It does not stop someone determined; the spending limit does.
- Each puzzle works once, and a signed session lasts two hours.
- Three interviews a day for each visitor, counted by a keyed hash of the internet address that changes daily. People behind one address share the count.
- A daily limit in dollars. The highest possible cost of each reply is set aside in the database before it is asked for, so many requests at once cannot pass the limit.
- When a limit is reached, the page says which, and offers the guided version.

**No answers in our database.** It holds only counts and cost. The report is kept in the browser. There is no link to share it, so it cannot reach an employer through us. "Save as PDF" is the browser's own printing.

**The model is Claude Opus 5.6**, through an adapter that can be replaced (`LLM_PROVIDER`). If its safety system declines a request, Anthropic's own fallback model answers. Anthropic keeps requests to this model for up to 30 days and [does not train on them](https://privacy.claude.com/en/articles/7996875-can-you-delete-data-that-i-sent-via-api). The page says so before anything is sent.

## Known limits

- No real model has been used yet. Tests use a stand-in.
- The visitor count trusts `cf-connecting-ip`, which Supabase sets. Whether a visitor can forge it for functions must be tried on a real deployment. If they can, the daily limit in dollars still holds.
- Feedback is in the language the person chose to answer in. The quote stays in their own words.
- Supabase pauses free projects after about a week without use. The site then offers the guided version.
