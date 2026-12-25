import type { Due, Subscriber, Subscribers } from '@prologue/newsletter'
import { database } from '../settings.ts'

/** The people who get emails, through the only functions the database offers for them. */
export function subscribersAt(url: string, key: string, { perVisitor, dayLimit }: { perVisitor: number; dayLimit: number }): Subscribers {
  const call = database(url, key)
  return {
    ask: async ({ visitor, address, email, skills, stage, home, cities, remote, every, language, wording }) =>
      (await call('newsletter_ask', { p_visitor: visitor, p_address: address, p_email: email, p_skills: skills, p_stage: stage, p_home: home, p_cities: cities, p_remote: remote, p_every: every, p_language: language, p_wording: wording, p_per_visitor: perVisitor, p_most: dayLimit })) as Awaited<ReturnType<Subscribers['ask']>>,
    confirm: async (id) => (await call('newsletter_confirm', { p_id: id })) === true,
    get: async (id) => (await call('newsletter_get', { p_id: id })) as Subscriber | null,
    change: async (id, { skills, stage, home, cities, remote, every }) => (await call('newsletter_change', { p_id: id, p_skills: skills, p_stage: stage, p_home: home, p_cities: cities, p_remote: remote, p_every: every })) === true,
    leave: async (id) => { await call('newsletter_leave', { p_id: id }) },
    block: async (email, address, why) => { await call('newsletter_block', { p_email: email, p_address: address, p_why: why }) },
    due: async (most) => (await call('newsletter_due', { p_most: most })) as Due[],
    plan: async (id, jobs) => (await call('newsletter_plan', { p_id: id, p_jobs: jobs, p_most: dayLimit })) === true,
    done: async (id) => { await call('newsletter_done', { p_id: id }) },
  }
}
