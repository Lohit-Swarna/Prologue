export const devops = `
# starting/first-deploy
Tell me about a time you put something online or set up a server, even for practice. What were the steps?
- I went through the steps in order.
- I said which parts I did myself.
- I said what went wrong, and how I found out.
- I named a step I would automate.

# starting/site-down
A website stops loading. You are the first to notice. What do you check, and in what order?
~ example, reason
- I checked that it is really down, and for whom.
- I moved from the outside in, such as the name, the network, the server and the app.
- I looked at what changed last.
- I told someone, and said what I knew.

# starting/secrets
A password was committed to a public repository. What do you do first, and then?
~ example, reason
- I changed the password first, because deleting the file is not enough.
- I checked whether it was used.
- I said how to keep secrets out of code.
- I would tell the people who need to know.

# working/automation
Tell me about something you automated that people used to do by hand. Was it worth it?
- I said what it was like before.
- I explained how it works, simply.
- I covered what happens when it fails.
- I compared the time saved with the time spent.

# working/incident
Tell me about an outage you helped to fix. What was your part?
- I gave the effect on people first.
- I went through it in order.
- I separated stopping the harm from finding the cause.
- I named a change that came from it.

# working/noisy-alerts
Tell me about alerts or monitoring you set up or improved. How did you decide what is worth waking someone for?
- I tied alerts to what people notice.
- I removed or changed some that did not help.
- I explained how a limit was chosen.
- I gave the result.

# senior/reliability
Tell me about a time you had to decide how reliable something should be, and what that was worth.
- I used numbers the business could understand.
- I explained what we chose not to protect.
- I designed for the most likely failure.
- I tested it, or said why not.

# senior/migration
Describe a large move, such as to a new cloud, cluster or build system. How did you keep things running?
- I explained why the move was needed.
- I moved in small steps that could be undone.
- I planned for the last, hardest part.
- I said what it cost, and what we gained.

# senior/developer-time
How have you made other engineers faster? How do you know that you did?
- I started from their real problem.
- I built the smallest useful thing.
- I measured or asked, before and after.
- I said what they did not like.

# lead/on-call
How have you made being on call fair and bearable for a team?
- I described how it was before, with facts.
- I fixed causes, not only the rota.
- I heard the people doing it.
- I said what changed.
`
