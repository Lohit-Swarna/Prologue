# Add interview questions

You need a GitHub account, and no programming. Each role has one file in
[`packages/role-packs/src/packs`](../packages/role-packs/src/packs).

1. **Open the file** for the role, such as `qa.ts`, and press the pencil button.
2. **Copy one block** and change it. A blank line goes between blocks:

   ```
   # working/hard-screen
   Tell me about the hardest screen or component you have shipped. What made it hard?
   ~ example, part
   - I described the need, not only the code.
   - I named the real difficulty, such as state, timing or many cases.
   - I compared at least two ways to do it.
   - I said how it did after release.
   ```

   - `#` is the stage, then a short name no other question in the file has. Stages are `starting` (students, interns, freshers), `working`, `senior` and `lead`.
   - The next line is the question, as you would say it.
   - `~` is optional. It limits what a follow-up may ask for: `example`, `part` (what they did themselves), `reason` or `result`.
   - The four `-` lines are what a strong answer covers. Write them as "I …", so a person can tick them about their own answer.
3. **Propose the change.** GitHub opens a pull request and checks the format for you.

**A good question** has many good answers, can be answered from study or personal projects at the `starting` stage, and never asks about age, family, health, religion or where someone is from.

A whole new role also needs a name in both languages and a place in the matching rules. Please open an issue for that.
