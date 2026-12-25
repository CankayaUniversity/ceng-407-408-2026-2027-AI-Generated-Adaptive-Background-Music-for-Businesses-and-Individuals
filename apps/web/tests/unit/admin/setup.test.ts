import { expect, test } from 'vitest'

import { findMissingSteps, setupSteps } from '../../../src/features/admin/setup/setup-steps'
import type { Schema } from '../../../src/lib/api/schema-type'

const provider = (settings: Schema<'SavedProvider'>['settings']) => ({
  settings,
  last_four: 'ab12',
  changed_at: '2026-12-25T10:00:00Z',
})

const languageModel = {
  service: 'openai_format',
  address: '',
  model: '',
  extra_fields: {},
} as const

const site = {
  sign_up_is_open: false,
  web_address: 'http://localhost:3000',
  songs_each_day: 10,
  operator: '',
  contact_email: null,
}

test('a new site needs each step', () => {
  const missing = findMissingSteps({
    providers: [],
    budget: { monthly_budget: null, spent_this_month: '0' },
    mail: null,
    site,
  })

  expect(missing).toEqual(setupSteps)
})

test('a budget of zero and an operator without an address are not ready', () => {
  const missing = findMissingSteps({
    providers: [
      provider({ kind: 'photo', ...languageModel }),
      provider({ kind: 'music', service: 'elevenlabs', model: 'music_v1', songs_at_once: 2 }),
    ],
    budget: { monthly_budget: '0.00', spent_this_month: '0' },
    mail: null,
    site: { ...site, operator: 'Kule Kahve' },
  })

  expect(missing).toEqual(['text', 'budget', 'mail', 'operator'])
})
