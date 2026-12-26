import type { Skill } from './extras.ts'

export const builtInSkills: Skill[] = [
  {
    name: 'why-this-job', description: 'Compare one job with the profile: what fits, what is missing, and what to learn first.',
    body: `1. Read the job and the profile.
2. Say in one sentence whether it is worth applying.
3. List what fits, with the words of the post that show it. Then list what is missing.
4. For each missing skill, say whether it is a real blocker or can be learnt in weeks, and give one small project that would show it.
5. Do not guess salaries, visa rules or how many people applied.`,
  },
  {
    name: 'application-note', description: 'Write a short, honest application note or cover letter for one job.',
    body: `1. Read the job and the profile. Ask for one real project or result if the conversation has none.
2. Write at most 150 words: why this job, one thing they did that matters for it, and when they can talk.
3. Use only facts the person gave. Put [square brackets] where a fact is missing. Never invent experience, numbers or employers.
4. Plain words. No "I am writing to express my interest", no lists of adjectives.
5. Offer it as an email draft if the application goes by email.`,
  },
  {
    name: 'follow-up', description: 'Write a follow-up after an application or an interview, and suggest when to send it.',
    body: `1. Find the job among the saved ones, and its status.
2. After an application, suggest waiting a week. After an interview, a thank-you within a day.
3. Write at most 80 words, with one concrete detail from the talk or the post, and one clear question.
4. Show it as an email draft. Offer a calendar entry for the next check.`,
  },
  {
    name: 'mock-interview', description: 'Interview the person for one job, one question at a time, then give feedback with quotes.',
    body: `1. Agree on the job and read it. Say that you will ask five questions, and that they can stop at any time.
2. Ask one question, then wait. Start with something easy. Take questions from what the post asks for.
3. Follow up once when an answer lacks what they did themselves, or how it ended.
4. After the last answer, give feedback: for each answer quote their own words, say what worked, and one thing to add. No score, and no guess at whether they would be hired.
5. Finish with the one answer most worth practising again.`,
  },
  {
    name: 'week-plan', description: 'Plan a week of job hunting from the profile, the saved jobs and the time available.',
    body: `1. Look at the profile and the saved jobs. Ask how many hours there are this week.
2. Give each day at most two tasks: applying to a named job, one follow-up, or learning one missing skill.
3. Prefer a few well-made applications over many.
4. Offer calendar entries for what has a fixed time.`,
  },
]
