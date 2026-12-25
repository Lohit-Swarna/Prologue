export const aiMl = `
# starting/first-model
Tell me about a model you trained or used, for a course or a project. What was it for?
- I said what goes in, what comes out, and who would use it.
- I said which parts I did myself.
- I compared it with something simple, such as a guess or a rule.
- I named where it goes wrong.

# starting/too-good
Your model scores 99 percent on your test data. Why might that not be good news?
~ example, reason
- I asked whether test data leaked into training.
- I asked whether one answer is just very common.
- I named a better measure for the task.
- I said how I would check on new data.

# starting/little-data
You have only a few hundred examples. How would you go about it?
~ example, reason
- I started with something simple.
- I considered a model trained by others.
- I kept some data aside for an honest test.
- I looked at the examples by hand.

# working/shipped
Tell me about a model or AI feature that real people used. How did you know that it worked?
- I said what would have happened without it.
- I explained how I measured it before and after release.
- I was clear about my own part.
- I named a mistake it made, and what we did.

# working/evaluate
Tell me about how you tested something whose answers are hard to mark, such as text from a language model.
- I described real examples used in the test.
- I said what counts as good, and who decided.
- I covered bad cases, not only average ones.
- I said how the test changed what we built.

# working/data-problem
Tell me about a time the problem was the data, not the model.
- I said how I noticed.
- I showed the effect on the results.
- I explained the fix, and what it cost.
- I said how to catch it earlier.

# senior/not-ml
Tell me about a time you decided not to use machine learning, or argued against it.
- I explained the need behind the request.
- I compared it with a simpler way.
- I said how I convinced people, or did not.
- I said how it turned out.

# senior/harm
Tell me about a model that could have treated some people unfairly or caused harm. What did you do?
- I named who could be hurt, and how.
- I tested for it, and said how.
- I made or proposed a real change.
- I was honest about what is still unknown.

# senior/production
Describe how you have kept a model working months after release.
- I explained what drifts, and how it is noticed.
- I covered when to retrain and when to go back.
- I gave a real case.
- I included cost and speed.

# lead/bets
How have you chosen between AI projects when nobody could promise that they would work?
- I set a small first test with a clear end.
- I said what evidence would make me stop.
- I told others honestly how uncertain it was.
- I gave a case that I stopped, or should have.
`
