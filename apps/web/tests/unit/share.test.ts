import { afterEach, expect, test, vi } from 'vitest'

import { canShare, copyText, shareLink } from '../../src/lib/share'

const link = { title: 'First light', url: 'http://localhost/song/a1' }

function refuse(name: string) {
  return () => Promise.reject(new DOMException('', name))
}

afterEach(() => {
  vi.unstubAllGlobals()
})

test('a link is copied', async () => {
  const writeText = vi.fn(() => Promise.resolve())

  vi.stubGlobal('navigator', { clipboard: { writeText } })

  await expect(copyText(link.url)).resolves.toBe('copied')
  expect(writeText).toHaveBeenCalledWith(link.url)
})

test('a browser that refuses to copy or cannot copy gives a named result', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: refuse('NotAllowedError') } })
  await expect(copyText(link.url)).resolves.toBe('blocked')

  vi.stubGlobal('navigator', {})
  await expect(copyText(link.url)).resolves.toBe('blocked')
  expect(canShare()).toBe(false)
})

test.each([
  ['AbortError', 'closed'],
  ['NotAllowedError', 'blocked'],
])('the share function of the phone with %s is %s', async (name, result) => {
  vi.stubGlobal('navigator', { share: refuse(name) })

  await expect(shareLink(link)).resolves.toBe(result)
})

test('an unknown problem of the share function is not hidden', async () => {
  vi.stubGlobal('navigator', { share: refuse('DataError') })

  await expect(shareLink(link)).rejects.toMatchObject({ name: 'DataError' })
})
