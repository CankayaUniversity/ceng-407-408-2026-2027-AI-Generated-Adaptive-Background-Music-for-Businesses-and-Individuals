import { expect, test } from 'vitest'

import {
  readExtraFields,
  writeExtraFields,
} from '../../../src/features/admin/services/extra-fields'

test.each([
  { entry: '', fields: {} },
  { entry: '{"temperature": 0.2}', fields: { temperature: 0.2 } },
  { entry: '{"temperature": ', fields: null },
  { entry: '[1, 2]', fields: null },
  { entry: 'null', fields: null },
  { entry: '"text"', fields: null },
])('the extra fields $entry', ({ entry, fields }) => {
  expect(readExtraFields(entry)).toEqual(fields)
})

test('saved extra fields come back without a change', () => {
  const fields = { chat_template_kwargs: { enable_thinking: false } }

  expect(readExtraFields(writeExtraFields(fields))).toEqual(fields)
  expect(writeExtraFields({})).toBe('')
})
