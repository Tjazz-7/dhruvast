import { describe, expect, it } from 'vitest'
import { normalizeUrl } from './url'

describe('normalizeUrl', () => {
  it('accepts full https links unchanged', () => {
    expect(normalizeUrl('https://en.wikipedia.org/wiki/Call_stack')).toBe(
      'https://en.wikipedia.org/wiki/Call_stack',
    )
  })

  it('adds https:// to bare addresses', () => {
    expect(normalizeUrl('ocw.mit.edu/courses')).toBe('https://ocw.mit.edu/courses')
  })

  // Regression: the URL parser alone turned "not a url at all" into
  // https://not%20a%20url%20at%20all/ and the form accepted it.
  it('rejects text with spaces', () => {
    expect(normalizeUrl('not a url at all')).toBeNull()
  })

  it('rejects addresses without a real domain', () => {
    expect(normalizeUrl('hello')).toBeNull()
  })

  it('rejects non-web links', () => {
    expect(normalizeUrl('javascript:alert(1)')).toBeNull()
    expect(normalizeUrl('ftp://files.example.com/x')).toBeNull()
  })

  it('rejects empty input', () => {
    expect(normalizeUrl('   ')).toBeNull()
  })
})
