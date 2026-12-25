import { expect, it } from 'vitest'
import en from './locales/en.json'
import hi from './locales/hi.json'

type Tree = { [key: string]: string | Tree }
const flat = (tree: Tree, prefix = ''): [string, string][] =>
  Object.entries(tree).flatMap(([k, v]) => (typeof v === 'string' ? [[prefix + k, v]] : flat(v, `${prefix}${k}.`)))
const slots = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort()

it('Hindi has every English message, with the same placeholders', () => {
  const hindi = new Map(flat(hi))
  expect([...hindi.keys()].sort()).toEqual(flat(en).map(([k]) => k).sort())
  for (const [key, text] of flat(en)) expect(slots(hindi.get(key) ?? ''), key).toEqual(slots(text))
})
