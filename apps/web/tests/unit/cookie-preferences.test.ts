import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { saveCookiePreferences } from '../../src/lib/cookie-preferences'
import { chooseAll, readChoiceCookie, writeChoiceCookie } from '../../src/lib/cookie-record'
import { readOwn, saveOwn } from '../../src/lib/own-storage'
import { rememberSearch } from '../../src/lib/recent-searches'

const saved = new Map<string, string>()
const getItem = vi.fn((name: string) => saved.get(name) ?? null)
const setItem = vi.fn((name: string, value: string) => saved.set(name, value))
const all = chooseAll(true)
const none = chooseAll(false)
const lifetime = 180 * 24 * 60 * 60 * 1000

beforeEach(() => {
  saved.clear()
  vi.clearAllMocks()
  vi.useFakeTimers()
  vi.stubGlobal('document', { cookie: '' })

  vi.stubGlobal('window', {
    location: { protocol: 'https:' },
    localStorage: {
      get length() {
        return saved.size
      },
      key: (place: number) => [...saved.keys()][place] ?? null,
      getItem,
      setItem,
      removeItem: (name: string) => saved.delete(name),
    },
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

test('new visitors and people who declined never read or write optional items', () => {
  saved.set('player of a visitor', 'old')

  expect(readOwn('player', null)).toBeNull()
  saveOwn('searches', 'ayse', 'rain')

  expect(saveCookiePreferences(none)).toBe(true)
  expect(readChoiceCookie()?.choices).toEqual(none)
  expect(saved.size).toBe(0)

  saveOwn('player', null, 'abc')
  expect(readOwn('plans', 'ayse')).toBeNull()
  expect(getItem).not.toHaveBeenCalled()
  expect(setItem).not.toHaveBeenCalled()
})

test('a changed choice removes only withdrawn categories for everyone', () => {
  expect(saveCookiePreferences(all)).toBe(true)

  saveOwn('player', null, 'abc')
  saveOwn('player', 'ayse', 'def')
  saveOwn('searches', 'ayse', 'jazz')
  saveOwn('plans', 'mehmet', 'ghi')
  saved.set('other of ayse', 'other')

  expect(saveCookiePreferences({ ...none, searches: true })).toBe(true)
  expect(readOwn('searches', 'ayse')).toBe('jazz')
  expect([...saved.keys()]).toEqual(['recent searches of ayse', 'other of ayse'])

  saveOwn('plans', 'ayse', 'abc')
  expect(readOwn('plans', 'ayse')).toBeNull()
  expect(saveCookiePreferences(none)).toBe(true)
  expect([...saved.keys()]).toEqual(['other of ayse'])
})

test('the cookie has a version, a date and three choices and expires after 180 days', () => {
  const choice = { ...none, player: true, plans: true }
  const { name, value } = writeChoiceCookie(choice)

  expect(value).toBe(`1.${Date.now()}.101`)
  expect(saveCookiePreferences(choice)).toBe(true)
  expect(document.cookie).toContain(`Max-Age=${lifetime / 1000}`)
  expect(document.cookie).toContain('Path=/')
  expect(document.cookie).toContain('SameSite=Lax')
  expect(document.cookie).toContain('Secure')

  document.cookie = `language=en; ${name}=${value}; other=1`
  vi.advanceTimersByTime(lifetime - 1)
  expect(readChoiceCookie()?.choices).toEqual(choice)
  vi.advanceTimersByTime(1)
  expect(readChoiceCookie()).toBeNull()
  saveOwn('player', null, 'abc')
  expect(setItem).not.toHaveBeenCalled()
})

test('malformed, future and unknown choices cannot grant access', () => {
  const { name, value } = writeChoiceCookie(all)

  for (const record of ['1.0.111', '2' + value.slice(1), value + '1', value.slice(0, -1) + '2']) {
    document.cookie = `${name}=${record}`
    expect(readChoiceCookie()).toBeNull()
  }

  document.cookie = `${name}=${value}; ${name}=${value}`
  expect(readChoiceCookie()).toBeNull()

  document.cookie = `${name}=${value}`
  vi.setSystemTime(Date.now() - 1)
  expect(readChoiceCookie()).toBeNull()
})

test('disallowed cookies report a failure without granting access', () => {
  vi.stubGlobal('document', {
    get cookie() {
      throw new DOMException('blocked', 'SecurityError')
    },
    set cookie(_: string) {
      throw new DOMException('blocked', 'SecurityError')
    },
  })

  expect(saveCookiePreferences(all)).toBe(false)
  saveOwn('searches', 'ayse', 'abc')
  expect(readOwn('player', null)).toBeNull()
  expect(getItem).not.toHaveBeenCalled()
  expect(setItem).not.toHaveBeenCalled()
})

test('searches before permission or from a withdrawn choice never come back', () => {
  rememberSearch('rain')
  saveCookiePreferences(all)
  rememberSearch('jazz')

  expect(readOwn('searches', null)).toBe('["jazz"]')

  saveCookiePreferences(none)
  saveCookiePreferences(all)
  rememberSearch('piano')

  expect(readOwn('searches', null)).toBe('["piano"]')
})

test('a browser ignoring a saved choice never reports success', () => {
  Object.defineProperty(document, 'cookie', { get: () => '', set: vi.fn() })

  expect(saveCookiePreferences(all)).toBe(false)
})
