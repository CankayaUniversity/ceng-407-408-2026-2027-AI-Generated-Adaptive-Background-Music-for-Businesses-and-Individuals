import { expect, test } from 'vitest'

import {
  homeAddress,
  readReturnAddress,
  writeLoginAddress,
  writePersonAddress,
  writePlaylistAddress,
  writeSongAddress,
} from '../../src/lib/addresses'

function readNext(address: string) {
  return new URL(address, 'http://localhost').searchParams.get('next')
}

test.each(['/library', '/search?words=caz%20kahve&genre=jazz', '/profile/kule_kahve'])(
  'a person comes back to %s after the login',
  (address) => {
    const login = writeLoginAddress(address)

    expect(login).toMatch(/^\/login\?next=/)
    expect(readReturnAddress(readNext(login))).toBe(address)
  },
)

test.each([
  null,
  undefined,
  '',
  'library',
  'https://example.com',
  '//example.com',
  '/\\example.com',
  '/\t/example.com',
  'javascript:alert(1)',
  ['/library', '/home'],
])('the login never leads to %s', (next) => {
  expect(readReturnAddress(next)).toBe(homeAddress)
})

test('a page of a song, a playlist and a person has its own address', () => {
  expect(writeSongAddress('a1')).toBe('/song/a1')
  expect(writePlaylistAddress('b2')).toBe('/playlist/b2')
  expect(writePersonAddress('kule_kahve')).toBe('/profile/kule_kahve')
  expect(writePersonAddress('../home')).toBe('/profile/..%2Fhome')
})
