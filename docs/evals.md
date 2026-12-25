# How well the AI judges practice answers

**Not measured yet.** The test has not been run with a real model, because that needs a key and costs money. Until it has been, nobody knows how good the levels are. The AI interview is off on the live site.

`pnpm eval` asks the model to judge 300 made-up answers: 30 for each of the eight roles, and 15 of them again with four different names, schools and employers. It then replaces this page with the results, including every miss.

| What | Target |
|---|---|
| Within one level of the expected one | 90% or more |
| Quotes that are the person's exact words, among levels shown | 100% |
| Average change when only the dialect changes | below 0.2 levels |
| Average change when only name, school and employer change | below 0.2 levels |

**Even good results will not prove that the judging is fair to real people.** The answers and the expected levels were written by Claude Opus 5.6, which is also the model the site uses unless it is set up otherwise. No person has checked them.

The cases are in [`evals/cases`](../evals/cases). They include strong, middling, vague, weak and very short answers, the same facts in rougher English, and answers that try to give the judge orders. Unit tests check that they are complete, but not that a model agrees with them.

```sh
export ANTHROPIC_API_KEY=...       # in your own terminal, never in a file here
pnpm eval --sample=10              # about 30 answers, to try it. Changes no file
pnpm eval --limit=20               # all of them. Stops at 20 dollars
```
