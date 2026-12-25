import { expect, test } from 'vitest'

import {
  needsPassword,
  readMailFields,
  writeMailAccount,
} from '../../../src/features/admin/site/mail-fields'

const saved = {
  account: {
    server: 'mail.example.com',
    port: 587,
    security: 'starttls',
    sender: 'music@example.com',
    username: 'music',
  },
  last_four: 'ab12',
  changed_at: '2026-12-25T10:00:00Z',
} as const

test.each([
  { changes: {}, isNeeded: false },
  { changes: { sender: 'hello@example.com' }, isNeeded: false },
  { changes: { server: 'mail.example.org' }, isNeeded: true },
  { changes: { port: '465' }, isNeeded: true },
  { changes: { security: 'tls' as const }, isNeeded: true },
  { changes: { server: 'mail.example.org', username: '' }, isNeeded: false },
])('the password is needed after $changes: $isNeeded', ({ changes, isNeeded }) => {
  expect(needsPassword(saved, { ...readMailFields(saved), ...changes })).toBe(isNeeded)
})

test('a first account with a username needs a password', () => {
  expect(needsPassword(null, { ...readMailFields(null), username: 'music' })).toBe(true)
})

test('an account without a username sends no password', () => {
  const account = writeMailAccount({ ...readMailFields(saved), username: ' ', password: 'old' })

  expect(account).toMatchObject({ port: 587, username: null, password: null })
})
