import { expect, it } from 'vitest'
import en from './locales/en.json'
import hi from './locales/hi.json'
import practiceEn from './locales/practice.en.json'
import practiceHi from './locales/practice.hi.json'
import settingsEn from './locales/settings.en.json'
import settingsHi from './locales/settings.hi.json'
import profileEn from './locales/profile.en.json'
import profileHi from './locales/profile.hi.json'

type Tree = { [key: string]: string | Tree }
const flat = (tree: Tree, prefix = ''): [string, string][] =>
  Object.entries(tree).flatMap(([k, v]) => (typeof v === 'string' ? [[prefix + k, v]] : flat(v, `${prefix}${k}.`)))
const slots = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort()

it.each([['main', en, hi], ['profile', profileEn, profileHi], ['practice', practiceEn, practiceHi], ['settings', settingsEn, settingsHi]] as [string, Tree, Tree][])('Hindi has every English message, with the same placeholders: %s', (_name, en, hi) => {
  const hindi = new Map(flat(hi))
  expect([...hindi.keys()].sort()).toEqual(flat(en).map(([k]) => k).sort())
  for (const [key, text] of flat(en)) expect(slots(hindi.get(key) ?? ''), key).toEqual(slots(text))
})
