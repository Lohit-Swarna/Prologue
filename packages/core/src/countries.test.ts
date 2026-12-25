import { describe, expect, it } from 'vitest'
import { allCities, citiesIn, countries, countryOfZone, countryZones, homeIn, jobPlace, readCities } from './index.ts'

describe('jobPlace', () => {
  it.each([
    [['Bengaluru, India'], false, ['in'], false, false], [['Remote - India'], false, ['in'], true, false], [['Remote'], false, [], true, true], [[], true, [], true, true],
    [['Remote', 'United States'], false, ['us'], true, false], [['Remote - US'], false, ['us'], true, false], [['Remote - DC'], false, [], true, false], [['Indianapolis'], false, [], false, false],
    [['東京都渋谷区'], false, ['jp'], false, false], [['Tokyo, JPN'], false, ['jp'], false, false], [['福岡県福岡市', 'リモート'], false, ['jp'], true, false],
    [['Dublin, CA'], false, ['us'], false, false], [['Dublin'], false, ['ie'], false, false], [['Cambridge, Massachusetts'], false, ['us'], false, false],
    [['Wilmington, DE'], false, ['us'], false, false], [['DE-Berlin'], false, ['de'], false, false], [['Porto Alegre'], false, ['br'], false, false],
    [['New Mexico, USA'], false, ['us'], false, false], [['Sydney, New South Wales'], false, ['au'], false, false], [['Hong Kong SAR China'], false, ['hk'], false, false],
    [['London, Montreal, Singapore'], false, ['gb', 'ca', 'sg'], false, false], [['Europe'], false, [], false, false],
    [['Home based - Worldwide'], false, [], true, true], [['Remote - US: Select locations'], false, ['us'], true, false],
  ] as const)('%j', (places, flag, found, remote, open) => expect(jobPlace([...places], flag)).toEqual({ countries: found, remote, open }))
  it('reads a region only for remote work', () => {
    expect(jobPlace(['Remote, APAC']).countries).toEqual(expect.arrayContaining(['in', 'jp']))
    expect(jobPlace(['Remote - Europe']).countries).toEqual(expect.arrayContaining(['es', 'fr', 'de', 'gb']))
    expect(jobPlace(['Remote - EU']).countries).not.toContain('gb')
  })
  it('uses the company\'s country when a post names none', () => {
    expect(jobPlace(['Hybrid'], false, 'jp').countries).toEqual(['jp'])
    expect(jobPlace(['Taipei'], false, 'jp').countries).toEqual(['tw'])
  })
})

describe('the visitor\'s country', () => {
  it('is guessed from the clock', () => {
    expect(['Asia/Calcutta', 'Asia/Tokyo', 'America/Bogota', 'Africa/Lagos', 'UTC'].map(countryOfZone)).toEqual(['in', 'jp', 'co', null, null])
  })
  it('has only real time zones, each once', () => {
    const zones = Object.values(countryZones).flatMap((z) => z.split(' '))
    expect(new Set(zones).size).toBe(zones.length)
    for (const zone of zones) expect(() => new Intl.DateTimeFormat('en', { timeZone: zone }), zone).not.toThrow()
  })
  it('refuses anything else', () => expect([homeIn('jp'), homeIn('xx'), homeIn('other'), homeIn(null)]).toEqual(['jp', null, 'other', null]))
  it('offers its cities', () => {
    expect(citiesIn('jp')).toEqual(['anywhere', 'tokyo', 'osaka', 'fukuoka'])
    expect([citiesIn('pl'), citiesIn('other')]).toEqual([['anywhere'], []])
    expect(new Set(allCities).size).toBe(allCities.length)
    expect(countries).toContain('jp')
  })
  it('reads cities saved before there were other countries', () => expect(readCities(['india', 'pune', 'x'])).toEqual(['anywhere', 'pune']))
})
