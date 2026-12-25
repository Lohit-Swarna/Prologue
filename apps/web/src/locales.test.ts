import { languages, type Language } from '@prologue/core'
import { expect, it } from 'vitest'
import { loadFirstTexts, loadPageTexts } from './locales.ts'

type Tree = { [key: string]: string | Tree }
const flat = (tree: Tree, prefix = ''): [string, string][] =>
  Object.entries(tree).flatMap(([k, v]) => (typeof v === 'string' ? [[prefix + k, v]] : flat(v, `${prefix}${k}.`)))
const slots = (s: string) => [...new Set(s.match(/\{\{\w+\}\}/g) ?? [])].sort()
const all = async (language: Language) => {
  const [[a, first], [b, others]] = await Promise.all([loadFirstTexts(language), loadPageTexts(language)])
  expect([a, b]).toEqual([language, language])
  return flat({ ...first, ...others } as Tree)
}

it.each(languages.filter((l) => l !== 'en'))('%s has every English message, with the same placeholders', async (language) => {
  const english = await all('en')
  const texts = new Map(await all(language))
  expect([...texts.keys()].sort()).toEqual(english.map(([k]) => k).sort())
  for (const [key, text] of english) {
    expect(texts.get(key), key).toBeTruthy()
    expect(slots(texts.get(key) ?? ''), key).toEqual(slots(text))
  }
})
