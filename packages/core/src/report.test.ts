import { findSkills } from '@prologue/skills'
import { describe, expect, it } from 'vitest'
import { countWords, addedFacts, isTheirWords, notEnough, settle, whatIsWrong, withoutNames, type Judgement } from './report.ts'

const said = 'I built a React page for my hostel. It loaded in 8 seconds, so I resized three images and it took 2 seconds.'
const good: Judgement = { score: 4, quote: 'I resized three images', worked: 'a', missing: 'b', stronger: 'My React page took 8 seconds. I resized 3 images and it took 2.', practise: 'c' }

describe('quotes', () => {
  it('must be copied exactly', () => {
    expect(isTheirWords('I resized three images', [said])).toBe(true)
    expect(isTheirWords('i resized three images', [said])).toBe(false)
    expect(isTheirWords('I resized the images', [said])).toBe(false)
  })
  it('must come from one answer, and not be joined from two', () => expect(isTheirWords('my hostel. It was slow', ['I built it for my hostel.', 'It was slow'])).toBe(false))
  it('must be long enough to mean something, unless it is the whole answer', () => {
    expect(isTheirWords('I', [said])).toBe(false)
    expect(isTheirWords('Not sure', ['Not sure'])).toBe(true)
    expect(isTheirWords(' ', [' '])).toBe(false)
  })
  it('cannot contain a mark for something taken out', () => expect(isTheirWords('I am [name] and I code', ['I am [name] and I code'])).toBe(false))
})

describe('a judgement', () => {
  const wrong = (over: Partial<Judgement>) => whatIsWrong({ ...good, ...over }, [said], 'Tell me about a page.', findSkills)
  const shown = (over: Partial<Judgement>) => settle({ ...good, ...over }, [said], 'Tell me about a page.', findSkills)
  it('is used when the quote and the facts are theirs', () => { expect(wrong({})).toBeNull(); expect(shown({})).toEqual(good) })
  it('has no level without a real quote', () => { expect(wrong({ quote: 'I am a genius at this' })).toContain('quote'); expect(shown({ quote: 'I am a genius at this' })).toEqual(notEnough) })
  it('loses a stronger version with invented facts, but keeps its level', () => {
    expect(wrong({ stronger: 'I used Docker and saved 40 percent.' })).toMatch(/40, docker/)
    expect(shown({ stronger: 'I used Docker.' })).toEqual({ ...good, stronger: '' })
  })
  it('may say there was not enough evidence', () => { expect(wrong({ score: null, quote: 'made up' })).toBeNull(); expect(shown({ score: null })).toEqual(notEnough) })
  it('reads numbers in words and with commas', () => {
    expect(addedFacts('10000 rows, 5 people, one page', 'Ten thousand? No, 10,000 rows and five people.', () => [])).toEqual([])
    expect(addedFacts('6 people', 'five people', () => [])).toEqual(['6'])
  })
})

describe('withoutNames', () => {
  const clean = (text: string) => withoutNames(text, findSkills)
  it.each([
    ['My name is Priya Sharma and I code.', 'My name is [name] and I code.'],
    ['Myself Rahul Verma, I am a student.', 'Myself [name], I am a student.'],
    ['my name is arjun and i code', 'my name is [name] and i code'],
    ["Hi, I'm Mary-Jane O'Neil.", "Hi, I'm [name]"],
    ['I study at Delhi Technological University now.', 'I study at [school] now.'],
    ['I was at the Indian Institute of Technology, Bombay.', 'I was at the [school], Bombay.'],
    ['I am from NIT Trichy.', 'I am from [school].'],
    ['I worked at Google for a year.', 'I worked at [employer] for a year.'],
    ['I interned with Bright Kites last May.', 'I interned with [employer] last May.'],
    ['At Infosys we had Java.', 'At [employer] we had Java.'],
    ['I left Sunrise Software Pvt Ltd in May.', 'I left [employer] in May.'],
    ['Mail me at a.b@example.com or +91 98765 43210.', 'Mail me at [contact] or [contact].'],
  ])('%s', (before, after) => expect(clean(before)).toBe(after))
  it('keeps what shows skill', () => {
    for (const text of ['I worked with React and Google Cloud.', 'I am good at Python.', 'I looked at Grafana first.', 'It took 1200 ms, then 300 ms.', 'I worked in Kubernetes.', "I'm using TypeScript"]) expect(clean(text)).toBe(text)
  })
})

describe('countWords', () => {
  it('counts words with and without spaces between them', () => {
    expect([countWords('I made it - twice.'), countWords('मैंने एक वेबसाइट बनाई'), countWords('買い物かごをReactで作りました'), countWords('')]).toEqual([4, 4, 7, 0])
  })
  it('lets a Japanese quote be proof', () => {
    expect(isTheirWords('買い物かごを作りました', ['私が買い物かごを作りました。'])).toBe(true)
    expect(isTheirWords('作り', ['私が買い物かごを作りました。'])).toBe(false)
  })
})
