export const frontend = `
# starting/first-page
Tell me about a page or small app you built, for a course, for a friend or for yourself. What does it do?
- I said who it was for and what they could do with it.
- I said which parts I built myself.
- I explained one choice, such as a layout or a library.
- I said what I would change now.

# starting/looks-wrong
A page you made looks right on your laptop, but broken on a phone. How would you find out why?
~ example, reason
- I said how I would see the problem, such as on a real phone or in the browser tools.
- I looked for a cause before changing things.
- I named a likely cause, such as a fixed width or a large image.
- I said how I would check that the fix works on other sizes.

# starting/slow-data
You show a list that comes from a server. What should the person see before it arrives, and if it never does?
~ example, reason
- I covered waiting, failure and an empty list.
- I said what the person can do next, such as try again.
- I gave a reason for my choices, from the person's side.
- I used something I have built or used as an example.

# working/hard-screen
Tell me about the hardest screen or component you have shipped. What made it hard?
- I described the need, not only the code.
- I named the real difficulty, such as state, timing or many cases.
- I compared at least two ways to do it.
- I said how it did after release.

# working/slow-page
Tell me about a time you made a page faster, or tried to. How did you know what to fix?
- I measured before changing anything.
- I named the biggest cause and how I found it.
- I gave the numbers before and after, or said why I had none.
- I said what the change cost, such as effort or complexity.

# working/access
How do you make sure that people using a keyboard or a screen reader can use what you build? Use a real example.
- I described something I built or fixed myself.
- I named real checks, such as using only the keyboard.
- I mentioned labels, focus or contrast where they mattered.
- I said how the team keeps it from breaking again.

# senior/architecture
Tell me about a large decision you made about how a front end is built. What else did you consider?
- I explained the problem the team had at the time.
- I compared real alternatives, fairly.
- I said what the decision cost, and who paid for it.
- I said what I learned once it was in use.

# senior/quality
How have you kept a front end healthy while several teams were changing it?
- I described the size and the problem with a real case.
- I named what I put in place, such as shared parts, tests or reviews.
- I said how I got other people to agree.
- I showed what changed as a result.

# senior/incident
Describe a serious problem in production that came from the front end. What did you do, in order?
- I dealt with the people affected before the root cause.
- I explained how the cause was found.
- I was clear about my own part.
- I named a lasting change that came from it.

# lead/ux-debt
Your team wants to rewrite an old front end, and the business wants features. How have you handled a choice like that?
- I put the cost of waiting in terms the business understood.
- I looked for a smaller step than a full rewrite.
- I said who I involved, and how the decision was made.
- I said what happened, including what went badly.
`
