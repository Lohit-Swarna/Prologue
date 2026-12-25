export const backend = `
# starting/first-service
Tell me about something you built that stores or serves data, such as an API, a script or a class project. How does it work?
- I followed one request or action from start to finish.
- I said which parts I built myself.
- I explained how the data is stored, and why like that.
- I named something I would improve.

# starting/wrong-answer
Your program gives the right result most of the time, but sometimes a wrong one. How would you track it down?
~ example, reason
- I tried to make the problem happen again first.
- I changed or checked one thing at a time.
- I named tools, such as logs, a debugger or a small test.
- I said how I would make sure it stays fixed.

# starting/bad-input
People will send your API missing, wrong or huge input. What do you do about it?
~ example, reason
- I checked input before using it.
- I said what the caller gets back when it is wrong.
- I thought about harmful input, not only mistakes.
- I gave an example from something I made or used.

# working/api-design
Tell me about an API you designed or changed that other people depend on. What did you have to think about?
- I said who used it and what they needed.
- I explained how I handled changes without breaking them.
- I covered errors and limits, not only success.
- I said what I would do differently now.

# working/slow-query
Tell me about a time something was slow because of the database. How did you find and fix it?
- I said how the problem was noticed and measured.
- I explained the cause, such as a missing index or too many queries.
- I gave the result in numbers where I could.
- I mentioned what the fix made worse, if anything.

# working/failure
One service you call is down. Tell me how you have handled that, or how a system you know handles it.
- I said what the person using the product sees.
- I covered time limits and trying again safely.
- I avoided making the failure spread.
- I used a real system as the example.

# senior/scale
Describe a system you worked on that outgrew its first design. How did you see it coming, and what did you change?
- I gave the size, in requests, data or people.
- I named the part that would break first, and how I knew.
- I moved in steps that could be undone.
- I said what I chose not to build.

# senior/consistency
Tell me about a time data was wrong or out of step between two systems. What did you do?
- I explained the effect on real people or money.
- I found why it happened, not only how to repair it.
- I described how I corrected the data safely.
- I said how it would be noticed sooner next time.

# senior/tradeoff
What technical decision of yours do you now think was wrong? How did you find out?
- I chose a decision that mattered.
- I explained why it looked right at the time.
- I took responsibility without blaming others.
- I said what I do differently since.

# lead/platform
How have you decided what a backend team should own, and what it should buy or leave to others?
- I used a real decision with real limits.
- I counted the cost of running it, not only of building it.
- I said how I heard the people who disagreed.
- I said how it turned out.
`
