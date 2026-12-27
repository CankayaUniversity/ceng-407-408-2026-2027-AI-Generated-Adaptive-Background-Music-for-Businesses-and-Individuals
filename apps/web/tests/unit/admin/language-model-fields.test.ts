import { expect, test } from 'vitest'

import {
  needsNewKey,
  readFields,
  readService,
  writeSettings,
} from '../../../src/features/admin/services/language-model-fields'
import type { Schema } from '../../../src/lib/api/schema-type'

const save = (settings: Schema<'SavedProvider'>['settings']) => ({
  settings,
  last_four: 'ab12',
  changed_at: '2026-12-27T10:00:00Z',
})

const openAiFormat = save({
  kind: 'text',
  service: 'openai_format',
  address: 'https://text.example.com/v1',
  model: 'text-1',
  extra_fields: { thinking: false },
})

const claude = save({ kind: 'text', service: 'anthropic', model: 'claude-1', extra_fields: {} })
const blank = { address: '', model: '', extraFields: '', key: '' }

test('a new form starts blank with the OpenAI format', () => {
  expect(readService(undefined)).toBe('openai_format')
  expect(readFields(undefined, 'openai_format')).toEqual(blank)
})

test('only the saved service has fields', () => {
  expect(readService(claude)).toBe('anthropic')
  expect(readFields(claude, 'anthropic')).toEqual({ ...blank, model: 'claude-1' })
  expect(readFields(claude, 'openai_format')).toEqual(blank)

  expect(readService(openAiFormat)).toBe('openai_format')
  expect(readFields(openAiFormat, 'anthropic')).toEqual(blank)

  expect(readFields(openAiFormat, 'openai_format')).toMatchObject({
    address: 'https://text.example.com/v1',
    model: 'text-1',
  })
})

test('a key is needed for a first service, a new service and a new address', () => {
  expect(needsNewKey(undefined, 'openai_format', '')).toBe(true)
  expect(needsNewKey(undefined, 'anthropic', '')).toBe(true)
  expect(needsNewKey(openAiFormat, 'anthropic', '')).toBe(true)
  expect(needsNewKey(openAiFormat, 'openai_format', 'https://other.example.com')).toBe(true)
  expect(needsNewKey(openAiFormat, 'openai_format', 'https://text.example.com/v1')).toBe(false)
  expect(needsNewKey(claude, 'anthropic', '')).toBe(false)
})

test('only the OpenAI format is saved with an address', () => {
  const typed = { ...readFields(openAiFormat, 'openai_format'), model: ' text-2 ', key: ' ' }

  expect(writeSettings('photo', 'openai_format', typed, {})).toEqual({
    kind: 'photo',
    service: 'openai_format',
    address: 'https://text.example.com/v1',
    model: 'text-2',
    extra_fields: {},
    key: null,
  })

  const fields = { ...readFields(claude, 'anthropic'), key: 'new-key' }

  expect(writeSettings('text', 'anthropic', fields, {})).toEqual({
    kind: 'text',
    service: 'anthropic',
    model: 'claude-1',
    extra_fields: {},
    key: 'new-key',
  })
})
