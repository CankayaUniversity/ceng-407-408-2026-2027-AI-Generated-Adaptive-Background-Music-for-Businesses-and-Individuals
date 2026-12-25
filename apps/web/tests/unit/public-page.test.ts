import { expect, test } from 'vitest'

import {
  adminAddress,
  forgotPasswordAddress,
  helpAddress,
  resetPasswordAddress,
} from '../../src/lib/addresses'
import { createPublicPage, pagesForSearch } from '../../src/lib/public-page'

test.each([
  [helpAddress, true],
  [forgotPasswordAddress, false],
  [resetPasswordAddress, false],
])('search engines and the page %s: %s', (address, index) => {
  const page = createPublicPage({ title: 'Page', description: 'Words', address })

  expect(page.robots).toEqual({ index })
  expect(page.alternates).toEqual({ canonical: address })
})

test('the list for search engines does not name the admin area', () => {
  expect(pagesForSearch.filter((address) => address.startsWith(adminAddress))).toEqual([])
})
