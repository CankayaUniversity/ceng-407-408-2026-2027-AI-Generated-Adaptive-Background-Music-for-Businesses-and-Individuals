import { expect, test } from 'vitest'

import { findInitials } from '../../src/components/initials'

test.each([
  ['Kule Kahve', 'tr', 'KK'],
  ['ilker ışık', 'tr', 'İI'],
  ['ilker', 'en', 'I'],
  ['  Ayşe   Nur  Öztürk ', 'tr', 'AÖ'],
  ['🎵 radyo', 'tr', '🎵R'],
  ['', 'tr', ''],
])('"%s" in %s has the initials %s', (name, language, initials) => {
  expect(findInitials(name, language)).toBe(initials)
})
