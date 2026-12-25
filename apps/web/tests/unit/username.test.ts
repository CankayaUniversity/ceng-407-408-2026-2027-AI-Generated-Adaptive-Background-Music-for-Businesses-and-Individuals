import { expect, test } from 'vitest'

import { judgeUsername } from '../../src/features/users/judge-username'

test.each([
  ['kule_kahve', 'own'],
  ['kule_01', 'new'],
  ['abc', 'new'],
  ['a'.repeat(30), 'new'],
  ['ab', 'wrong'],
  ['a'.repeat(31), 'wrong'],
  ['kule kahve', 'wrong'],
  ['çınar', 'wrong'],
  ['Kule', 'wrong'],
  ['kule\n', 'wrong'],
  ['', 'wrong'],
])('the username "%s" is %s', (name, answer) => {
  expect(judgeUsername(name, 'kule_kahve')).toBe(answer)
})
