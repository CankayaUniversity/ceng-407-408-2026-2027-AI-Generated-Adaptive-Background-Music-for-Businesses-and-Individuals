import { expect, test } from 'vitest'

import { hasChanges } from '../../src/lib/use-draft'

const saved = { model: 'small', isOpen: false }

test.each([
  { changes: {}, isChanged: false },
  { changes: { model: 'small' }, isChanged: false },
  { changes: { model: 'large' }, isChanged: true },
  { changes: { model: 'small', isOpen: true }, isChanged: true },
])('$changes is a change: $isChanged', ({ changes, isChanged }) => {
  expect(hasChanges(saved, changes)).toBe(isChanged)
})
