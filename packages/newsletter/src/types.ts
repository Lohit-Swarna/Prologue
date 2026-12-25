import type { City, Home, Language, PersonStage } from '@prologue/core'

export const rhythms = ['week', 'day'] as const
export type Rhythm = (typeof rhythms)[number]
/** What someone chose. This, their address and their consent are all that is kept about them. */
export interface Choices { skills: string[]; stage: PersonStage | null; home: Home; cities: City[]; remote: boolean; every: Rhythm }
export interface Subscriber extends Choices { id: string; email: string; language: Language }
/** An email that is due. `planned` is set when an earlier try stopped half-way: those jobs, and no others, are tried again. */
export interface Due extends Subscriber { due: string; planned: string[] | null; sent: string[] }

export type Refusal = 'visitor' | 'busy'
export interface Ask extends Choices { email: string; language: Language; /** Keyed hashes. */ visitor: string; address: string; /** Which consent text was shown. */ wording: string }

/** Who gets emails. Kept in the database, which no browser can reach. */
export interface Subscribers {
  /** Notes a wish to get emails. Null when no email may be sent, which the visitor is not told. */
  ask(ask: Ask): Promise<{ refused: Refusal } | { id: string; confirmed: boolean } | null>
  confirm(id: string): Promise<boolean>
  get(id: string): Promise<Subscriber | null>
  change(id: string, choices: Choices): Promise<boolean>
  leave(id: string): Promise<void>
  /** An address that bounced or complained never gets another email. */
  block(email: string, address: string, why: 'bounced' | 'complained'): Promise<void>
  /** Takes emails that are due, so that no other run takes them in the next 15 minutes. */
  due(most: number): Promise<Due[]>
  /** Notes which jobs are about to be sent. False when the day's emails are used up. */
  plan(id: string, jobs: string[]): Promise<boolean>
  done(id: string): Promise<void>
}

export interface Mail { to: string; subject: string; text: string; html: string; headers?: Record<string, string>; /** The same key never sends twice. */ key: string }
/** Sends one email, or throws. The error never says to whom. */
export interface Mailer { send(mail: Mail): Promise<void> }

export type Kept = Choices & { email: string }
/** What the site asks of the service. Each call can fail with one of the reasons the site explains. */
export interface Newsletter {
  ask(email: string, language: Language, choices: Choices, signal: AbortSignal): Promise<void>
  /** The links in emails carry a signed token, so none of these need a password. */
  confirm(token: string): Promise<Kept & { token: string }>
  read(token: string): Promise<Kept>
  change(token: string, choices: Choices): Promise<Kept>
  leave(token: string): Promise<void>
}
