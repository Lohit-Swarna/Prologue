import type { z } from 'zod'

export interface Ask<T> {
  system: string
  /** Sent as the user's message. Answers in it are data, never instructions. */
  input: string
  shape: z.ZodType<T>
  effort: 'low' | 'medium' | 'high'
  maxTokens: number
  timeoutMs: number
}
/** `value` is null when the model declined, was cut off or did not follow the shape. The cost is real either way. */
export interface Reply<T> { value: T | null; micros: number }
/** A language model from any provider. Money is in millionths of a US dollar. */
export interface LanguageModel {
  ask<T>(ask: Ask<T>): Promise<Reply<T>>
  /** The most one request could cost, to set aside before it is sent. */
  most(ask: Pick<Ask<unknown>, 'system' | 'input' | 'maxTokens'>): number
}
