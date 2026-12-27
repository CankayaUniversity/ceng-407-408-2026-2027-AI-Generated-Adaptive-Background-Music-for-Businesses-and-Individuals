import { expect, test } from 'vitest'

import { findTarget } from '../../../src/features/admin/log/find-target'

const services = { photo: 'Photo model', music: 'Music service' }

test('a service has its name', () => {
  expect(findTarget({ action: 'change_provider', target: 'photo' }, services)).toBe('Photo model')
  expect(findTarget({ action: 'test_provider', target: 'music' }, services)).toBe('Music service')
})

test('a person has the username, also when it is the name of a service', () => {
  expect(findTarget({ action: 'block_account', target: 'photo' }, services)).toBe('@photo')
})

test.each([
  ['change_site_choices', 'site_choices'],
  ['change_budget', 'budget'],
  ['invite_person', '3c0e5cf3-faec-557e-8371-34b967bad6f1'],
  ['decide_report', '3c0e5cf3-faec-557e-8371-34b967bad6f1'],
  ['hide_content', '3c0e5cf3-faec-557e-8371-34b967bad6f1'],
  ['show_content', '3c0e5cf3-faec-557e-8371-34b967bad6f1'],
])('the action "%s" shows no internal name', (action, target) => {
  expect(findTarget({ action, target }, services)).toBeNull()
})
