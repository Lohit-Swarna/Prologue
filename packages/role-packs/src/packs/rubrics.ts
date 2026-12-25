/**
 * What each level looks like, for each role and career stage. Lines go from level 1 to level 5.
 * Level 4 is what an interviewer usually hopes for at that stage, so a strong student gets a 4 or 5
 * as a student, and is never compared with someone who has worked for years.
 */
export const rubrics = `
# frontend/starting
Says nothing about building a page, or only names tools.
Says in general what a page or a tool does, without anything they made or tried.
Describes a page they made or a sound idea, but their own part, the reason or the check is missing.
Describes one real page or a clear method, says what they did, and gives a reason a visitor would care about.
Also shows what went wrong or what they would change, and thinks about other screens, slow networks or people using a keyboard.
# frontend/working
Says nothing about front-end work, or only names tools.
Speaks of interfaces in general, with no real case from their work.
Gives a real case, but it is unclear what they did, how they found the cause or what changed.
Gives a real case with their own part, how they looked for the cause, why they chose the fix and what changed for people.
Also compares other ways, measures the result, and covers states or people that are easily forgotten.
# frontend/senior
Says nothing about front-end decisions.
Gives opinions on frameworks or quality without a case they were responsible for.
Describes a decision they made, but not what it cost, or how it held up.
Explains a decision across several screens or teams, the choices they turned down, and what happened later.
Also shows how others could keep to it without them, and what evidence changed their mind.
# frontend/lead
Says nothing about leading front-end work.
Speaks of leading in general, without a case.
Gives a case, but not how they decided, or what it did for the team and the people using the product.
Gives a case with the choice they faced, how they weighed it with others, and the result.
Also takes responsibility for what went badly, and changed how the team works because of it.

# backend/starting
Says nothing about a program, data or a service, or only names tools.
Says in general what an API or a database is, without anything they made or tried.
Describes something they built or a sound idea, but not how the data moves, their own part or the reason.
Follows data through something real or gives a clear method, says what they did, and gives a reason for one choice.
Also covers what happens with bad input or a failure, and how they checked it.
# backend/working
Says nothing about back-end work, or only names tools.
Speaks of services in general, with no real case from their work.
Gives a real case, but it is unclear what they did, how they found the cause or what changed.
Gives a real case with their own part, how they found the cause, why they chose the fix, and the result.
Also compares other ways, measures the result, and covers failure, limits or the people who call the service.
# backend/senior
Says nothing about the design of a system.
Gives opinions on architecture without a system they were responsible for.
Describes a system and a change to it, but not the signs that led to it or what it cost.
Explains the signs, the choices they turned down, how it was changed safely, and what happened later.
Also shows what they got wrong or would do again, with evidence, and how others could run it.
# backend/lead
Says nothing about leading back-end work.
Speaks of leading in general, without a case.
Gives a case, but not how they decided, or what it did for the team and the service.
Gives a case with the choice they faced, how they weighed cost, risk and people, and the result.
Also takes responsibility for what went badly, and changed how the team works because of it.

# full-stack/starting
Says nothing about building an app, or only names tools.
Says in general how apps work, without anything they made or tried.
Describes an app or a sound idea, but not how the screen, the server and the data connect, or what they did.
Follows one action from the screen to the data and back or gives a clear method, says what they did, and gives a reason.
Also covers what happens when a part fails, and what they would change now.
# full-stack/working
Says nothing about building features, or only names tools.
Speaks of features in general, with no real case from their work.
Gives a real case, but it is unclear what they did, how they decided or what changed.
Gives a real case across the parts of the app, with their own part, the reasons and the result.
Also says what was left out and why, and how they learned whether it worked for people.
# full-stack/senior
Says nothing about the shape of a product or a risky change.
Gives opinions on structure without a product they were responsible for.
Describes a decision they made, but not what it cost, or how it held up.
Explains the choice, what they turned down, how they lowered the risk, and what happened later.
Also shows what they learned from the result, and how others came to work better because of it.
# full-stack/lead
Says nothing about leading.
Speaks of priorities or people in general, without a case.
Gives a case, but not how they decided, or what it did for the team and the product.
Gives a case with the choice they faced, how they told people, and the result.
Also takes responsibility for what went badly, and changed how the team works because of it.

# mobile/starting
Says nothing about building an app, or only names tools.
Says in general what apps do, without anything they made or tried.
Describes an app or a sound idea, but their own part, the reason or the check is missing.
Describes one real app or a clear method, says what they did, and thinks about a real phone in someone's hand.
Also covers no signal, small screens, older phones or battery, and how they checked it.
# mobile/working
Says nothing about app work, or only names tools.
Speaks of apps in general, with no real case from their work.
Gives a real case, but it is unclear what they did, how they found the cause or what changed.
Gives a real case with their own part, how they found the cause on real devices, and the result for people.
Also compares other ways, measures the result, and covers people who say no, are offline or do not update.
# mobile/senior
Says nothing about decisions for an app.
Gives opinions on platforms without an app they were responsible for.
Describes a decision they made, but not what it cost, or how it held up.
Explains the choice, what they turned down, how old versions were kept safe, and what happened later.
Also uses figures such as crash rates to show it, and says what they would do differently.
# mobile/lead
Says nothing about leading app work.
Speaks of leading in general, without a case.
Gives a case, but not how they decided, or what it did for the team and the app.
Gives a case with the choice they faced, how they weighed dates, risk and people, and the result.
Also takes responsibility for what went badly, and changed how the team works because of it.

# data/starting
Says nothing about using data, or only names tools.
Says in general what analysis is, without anything they did or tried.
Describes an analysis or a sound idea, but not where the data came from, their own part or how sure they are.
Starts from a question, says what they did with the data and why, and says what they found or would check.
Also says what the data cannot show, and how they looked for mistakes.
# data/working
Says nothing about data work, or only names tools.
Speaks of data in general, with no real case from their work.
Gives a real case, but it is unclear what they did, how they checked it or who used it.
Gives a real case with their own part, how they checked the numbers, and what someone did with them.
Also compares other ways, notices trouble before others do, and is honest about how sure they were.
# data/senior
Says nothing about responsibility for data.
Gives opinions on data quality or cost without a case they were responsible for.
Describes a change they made, but not the cause, what it cost or how it held up.
Explains the cause, the choices they turned down, how they brought people along, and what happened later.
Also shows it with figures, and changed how the work is done so that it did not come back.
# data/lead
Says nothing about leading data work.
Speaks of leading in general, without a case.
Gives a case, but not how they decided, or what it did for the team and those it serves.
Gives a case with the choice they faced, how they weighed the requests with others, and the result.
Also takes responsibility for what went badly, and changed how the team works because of it.

# ai-ml/starting
Says nothing about a model or data, or only names tools.
Says in general what machine learning is, without anything they did or tried.
Describes a model or a sound idea, but not the data, how it was checked or their own part.
Says what the model was for, what data it learned from, what they did, and how they checked it on data it had not seen.
Also compares it with something simpler, and says where it fails.
# ai-ml/working
Says nothing about model work, or only names tools.
Speaks of models in general, with no real case from their work.
Gives a real case, but it is unclear what they did, how it was tested or whether it helped.
Gives a real case with their own part, a fair test, and what changed for the people using it.
Also looks at kinds of mistakes, not only one score, and says what the test could not show.
# ai-ml/senior
Says nothing about decisions on models.
Gives opinions on AI without a system they were responsible for.
Describes a decision they made, but not the evidence, what it cost or how it held up.
Explains the evidence, the simpler or safer choices they weighed, and what happened after release.
Also watches for harm or drift, says who could be hurt, and changed course because of what they saw.
# ai-ml/lead
Says nothing about leading AI work.
Speaks of leading in general, without a case.
Gives a case, but not how they decided, or what it did for the team and the product.
Gives a case with the choice they faced, how they tested the bet cheaply, when they would stop, and the result.
Also takes responsibility for what went badly, and changed how the team works because of it.

# devops/starting
Says nothing about running software, or only names tools.
Says in general what servers or the cloud are, without anything they did or tried.
Describes something they set up or a sound idea, but steps, reasons or checks are missing.
Gives clear steps in a sensible order, says what they did and why, and how they knew that it worked.
Also covers what could go wrong, how to undo it, and how to keep it safe.
# devops/working
Says nothing about running systems, or only names tools.
Speaks of operations in general, with no real case from their work.
Gives a real case, but it is unclear what they did, how they decided or what changed.
Gives a real case with their own part, the order of their steps, the reasons and the result.
Also measures the result, says what was not worth doing, and stopped it from happening again.
# devops/senior
Says nothing about reliability or large changes.
Gives opinions on platforms without a system they were responsible for.
Describes a change they led, but not what it cost, how risk was lowered or how it held up.
Explains what it was worth, the choices they turned down, how things kept running, and what happened later.
Also shows it with figures, and says what they got wrong and changed.
# devops/lead
Says nothing about leading.
Speaks of leading in general, without a case.
Gives a case, but not how they decided, or what it did for the people on the team.
Gives a case with the choice they faced, how they listened to the team, and the result.
Also takes responsibility for what went badly, and changed how the team works because of it.

# qa/starting
Says nothing about testing, or only names tools.
Says in general that testing matters, without anything they tested or would test.
Names some checks or a real bug, but not the order, the reason or how to repeat it.
Gives clear checks or a clear report, puts the most important first, and says why.
Also covers unusual input, other devices or people, and says what was not tested.
# qa/working
Says nothing about testing work, or only names tools.
Speaks of testing in general, with no real case from their work.
Gives a real case, but it is unclear what they did, how they decided or what changed.
Gives a real case with their own part, how they chose or found the cause, and the result.
Also says what they left out and why, and used evidence to bring others along.
# qa/senior
Says nothing about planning quality.
Gives opinions on quality without a product they were responsible for.
Describes a plan or a bug that got through, but not the risks weighed or what changed.
Explains the risks, what they chose not to test, how it held up, and what changed later.
Also shows it with figures, and made other people better at preventing bugs.
# qa/lead
Says nothing about leading.
Speaks of leading in general, without a case.
Gives a case, but not how they decided, or what it did for the team and the product.
Gives a case with the choice they faced, how they brought others in, and the result.
Also takes responsibility for what went badly, and changed how the team works because of it.
`
