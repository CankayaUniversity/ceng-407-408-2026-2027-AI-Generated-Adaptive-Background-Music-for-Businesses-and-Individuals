import { expect, test } from 'vitest'

import { genres, reportReasons, venueTypes, visibilities } from '../../src/lib/choices'
import { texts } from '../../src/locales/languages'

test.each([
  { choices: genres, names: texts.tr.genres },
  { choices: venueTypes, names: texts.tr.venueTypes },
  { choices: visibilities, names: texts.tr.visibilities },
  { choices: reportReasons, names: texts.tr.reportReasons },
])('each name is a choice: $choices', ({ choices, names }) => {
  expect([...choices].sort()).toEqual(Object.keys(names).sort())
})
