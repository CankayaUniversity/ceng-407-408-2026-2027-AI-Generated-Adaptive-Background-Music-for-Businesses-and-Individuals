import { expect, test } from 'vitest'

import { loginAddress } from '../../src/lib/addresses'
import { readSiteAddress, writeFullAddress } from '../../src/lib/site-address'

test.each([
  [{ 'x-forwarded-host': 'muzik.example', 'x-forwarded-proto': 'https' }, 'https://muzik.example/'],
  [{ host: 'localhost:3000', 'x-forwarded-proto': 'http' }, 'http://localhost:3000/'],
  [{ host: 'inside:3000', 'x-forwarded-host': 'a.example, b.example' }, 'https://a.example/'],
  [{ host: 'not a host' }, undefined],
])('the headers %o give the address %s', (names, address) => {
  expect(readSiteAddress(new Headers(names))?.href).toBe(address)
})

test('a full address has the site and the page', () => {
  expect(writeFullAddress(new URL('https://muzik.example'), loginAddress)).toBe(
    'https://muzik.example/login',
  )
})
