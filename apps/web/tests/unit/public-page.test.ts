import { expect, test } from 'vitest'

import { forgotPasswordAddress, helpAddress, resetPasswordAddress } from '../../src/lib/addresses'
import { complaintAddress, legalLinks } from '../../src/lib/legal-links'
import { createPublicPage, pagesForSearch } from '../../src/lib/public-page'
import { languages } from '../../src/locales/languages'
import { legalTexts } from '../../src/locales/legal-texts'

test.each(languages)('legal links reach public notices in %s', (language) => {
  const documents = legalTexts[language]

  expect(Object.keys(documents).sort()).toEqual(Object.keys(legalLinks).sort())
  expect(pagesForSearch).toEqual(expect.arrayContaining(Object.values(legalLinks)))

  const anchors = documents.copyright.sections.map(({ id }) => `${legalLinks.copyright}#${id}`)

  expect(anchors).toContain(complaintAddress)

  expect(documents.privacy.sections.map(({ id }) => id)).toEqual(
    expect.arrayContaining(['operator', 'companies', 'device', 'rights']),
  )
})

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
  expect(pagesForSearch.filter((address) => address.includes('admin'))).toEqual([])
})
