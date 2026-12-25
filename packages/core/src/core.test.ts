import { describe, expect, it } from 'vitest'
import { restoredPath, storageKey } from './index.ts'

describe('storageKey', () => {
  it('separates products and environments', () => {
    expect(storageKey('prologue', 'staging', 'theme')).toBe('prologue:staging:theme')
  })
  it('rejects parts that could collide', () => {
    expect(() => storageKey('prologue', 'a:b', 'theme')).toThrow()
  })
})

describe('restoredPath', () => {
  const base = '/prologue/staging/'
  it('restores a path with its query and hash', () => {
    expect(restoredPath('?p=' + encodeURIComponent('settings/?a=1#x'), base)).toBe('/prologue/staging/settings/?a=1#x')
  })
  it('ignores a missing path', () => expect(restoredPath('', base)).toBeNull())
  it('refuses to leave the base', () => {
    expect(restoredPath('?p=../../lumi/', base)).toBeNull()
  })
  it('keeps a protocol-relative value inside the site', () => {
    expect(restoredPath('?p=//evil.example/', base)).toMatch(/^\/prologue\/staging\//)
  })
})
