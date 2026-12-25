import { afterEach, expect, test, vi } from 'vitest'

import { sendFile } from '../../src/lib/api/send-file'
import { largestPhoto } from '../../src/lib/limits'
import { preparePhoto } from '../../src/lib/prepare-photo'

function makeFile(type: string, size = 4) {
  return new File([new Uint8Array(size)], 'room', { type })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

test('a wrong type and a large photo are refused', async () => {
  const limit = largestPhoto * 1024 * 1024

  await expect(preparePhoto(makeFile('image/gif'))).resolves.toEqual({ name: 'wrongType' })

  await expect(preparePhoto(makeFile('image/png', limit + 1))).resolves.toEqual({
    name: 'tooLarge',
  })
})

test('a broken photo has a name, and another error is not hidden', async () => {
  const open = vi.fn().mockRejectedValue(new DOMException('Broken', 'InvalidStateError'))

  vi.stubGlobal('createImageBitmap', open)

  await expect(preparePhoto(makeFile('image/png'))).resolves.toEqual({ name: 'unreadable' })

  open.mockRejectedValue(new TypeError('Not a function'))

  await expect(preparePhoto(makeFile('image/png'))).rejects.toThrow('Not a function')
})

test('a file goes out as it is, with the address and the method of the request', async () => {
  const send = vi.fn<typeof fetch>().mockResolvedValue(new Response())
  const file = makeFile('image/jpeg')

  vi.stubGlobal('fetch', send)

  await sendFile(file).fetch(
    new Request('http://localhost/api/users/me/picture', { method: 'PUT' }),
  )

  const [address = ''] = send.mock.lastCall ?? []
  const request = new Request(address)

  expect(request).toMatchObject({ method: 'PUT', url: 'http://localhost/api/users/me/picture' })
  expect(request.headers.get('content-type')).toBe('image/jpeg')
  await expect(request.arrayBuffer()).resolves.toHaveProperty('byteLength', 4)
})
