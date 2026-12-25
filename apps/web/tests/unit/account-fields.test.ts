import { expect, test } from 'vitest'

import { isEmail, isLongEnough } from '../../src/features/auth/check-fields'

test.each([
  ['kule@example.com', true],
  [' kule@example.com ', true],
  ['kule', false],
  ['kule@', false],
  ['kule@ex ample.com', false],
  ['', false],
])('the email address "%s" is accepted: %s', (email, answer) => {
  expect(isEmail(email)).toBe(answer)
})

test('a password counts what the person sees', () => {
  expect(isLongEnough('123456789')).toBe(false)
  expect(isLongEnough('1234567890')).toBe(true)
  expect(isLongEnough('🎵'.repeat(5))).toBe(false)
  expect(isLongEnough('🎵'.repeat(10))).toBe(true)
})
