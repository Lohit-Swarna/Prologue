import { addPast, interview, newPractice, restorePast, restorePractice, startInterview, type Interview, type InterviewEvent, type InterviewStart, type PracticePrefs } from '@prologue/core'
import { stored } from './stored.ts'

export const practiceStore = stored('practice', newPractice, restorePractice)
export const pastStore = stored<Interview[]>('interviews', [], restorePast)

export const choose = (change: Partial<PracticePrefs>): void => { void practiceStore.update((p) => ({ ...p, prefs: { ...p.prefs, ...change } })) }
export function begin(start: Omit<InterviewStart, 'id' | 'now'>): void {
  const current = startInterview({ ...start, id: crypto.randomUUID(), now: Date.now() })
  void practiceStore.update((p) => ({ ...p, current }))
}
/** Applies an event to the interview under way, or to an earlier one being looked at. */
export function act(id: string, event: InterviewEvent): void {
  void practiceStore.update((p) => {
    const current = p.current?.id === id ? interview(p.current, event) : p.current
    return current === p.current ? p : { ...p, current }
  })
  if (event.type === 'cover' || event.type === 'note') void pastStore.update((past) => (past.some((i) => i.id === id) ? past.map((i) => (i.id === id ? interview(i, event) : i)) : past))
}
/** Moves a finished interview to the earlier ones. It is saved there before it leaves here. */
export async function finishReview(done: Interview): Promise<void> {
  await pastStore.update((past) => addPast(past, done))
  await practiceStore.update((p) => (p.current?.id === done.id ? { ...p, current: null } : p))
}
