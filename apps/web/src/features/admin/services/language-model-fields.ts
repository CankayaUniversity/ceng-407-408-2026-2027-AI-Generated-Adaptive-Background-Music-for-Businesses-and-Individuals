import type { Schema } from '@/lib/api/schema-type'

import { writeExtraFields } from './extra-fields'

type SavedProvider = Schema<'SavedProvider'>
type NewSettings = Schema<'NewOpenAiFormatSettings'> | Schema<'NewClaudeSettings'>

export type LanguageModelKind = NewSettings['kind']

export type LanguageModelService = NewSettings['service']

export type LanguageModelFields = {
  address: string
  model: string
  extraFields: string
  key: string
}

export function readService(saved: SavedProvider | undefined): LanguageModelService {
  const service = saved?.settings.service

  switch (service) {
    case 'openai_format':
    case 'anthropic':
      return service
    case 'elevenlabs':
    case undefined:
      return 'openai_format'
  }
}

export function readFields(
  saved: SavedProvider | undefined,
  service: LanguageModelService,
): LanguageModelFields {
  const settings = saved?.settings

  if (settings?.service !== service) {
    return { address: '', model: '', extraFields: '', key: '' }
  }

  return {
    address: settings.service === 'openai_format' ? settings.address : '',
    model: settings.model,
    extraFields: writeExtraFields(settings.extra_fields),
    key: '',
  }
}

export function needsNewKey(
  saved: SavedProvider | undefined,
  service: LanguageModelService,
  address: string,
): boolean {
  return saved?.settings.service !== service || readFields(saved, service).address !== address
}

export function writeSettings(
  kind: LanguageModelKind,
  service: LanguageModelService,
  fields: LanguageModelFields,
  extraFields: NewSettings['extra_fields'],
): NewSettings {
  const settings = {
    kind,
    model: fields.model.trim(),
    extra_fields: extraFields,
    key: fields.key.trim() || null,
  }

  switch (service) {
    case 'openai_format':
      return { ...settings, service, address: fields.address.trim() }
    case 'anthropic':
      return { ...settings, service }
  }
}
