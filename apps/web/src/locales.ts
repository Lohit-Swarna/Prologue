import type en from './locales/en.json'

export const languages = ['en', 'hi'] as const
export type Language = (typeof languages)[number]
export type Messages = typeof en
