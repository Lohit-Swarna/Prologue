/** The languages of the site. Each is also the first part of its addresses, except English. */
export const languages = ['en', 'hi', 'es', 'pt', 'fr', 'de', 'ja'] as const
export type Language = (typeof languages)[number]
/** Each language's name for itself, and in English. */
export const languageNames: Record<Language, { own: string; english: string }> = {
  en: { own: 'English', english: 'English' }, hi: { own: 'हिन्दी', english: 'Hindi' }, es: { own: 'Español', english: 'Spanish' },
  pt: { own: 'Português', english: 'Portuguese' }, fr: { own: 'Français', english: 'French' }, de: { own: 'Deutsch', english: 'German' }, ja: { own: '日本語', english: 'Japanese' },
}
export const languageIn = (value: unknown): Language | null => languages.find((l) => l === value) ?? null
