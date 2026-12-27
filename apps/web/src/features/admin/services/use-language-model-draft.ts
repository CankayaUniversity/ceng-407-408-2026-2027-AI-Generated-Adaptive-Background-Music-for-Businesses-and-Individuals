import type { Schema } from '@/lib/api/schema-type'
import { useDraft } from '@/lib/use-draft'

import { readFields, readService, type LanguageModelService } from './language-model-fields'

export function useLanguageModelDraft(saved: Schema<'SavedProvider'> | undefined) {
  const choice = useDraft(saved, (provider) => ({ service: readService(provider) }))

  const drafts = {
    openai_format: useDraft(saved, (provider) => readFields(provider, 'openai_format')),
    anthropic: useDraft(saved, (provider) => readFields(provider, 'anthropic')),
  }

  const { service } = choice.fields
  const { fields, isChanged, change } = drafts[service]

  return {
    service,
    fields,
    isChanged: choice.isChanged || isChanged,
    change,
    chooseService: (chosen: LanguageModelService) => choice.change({ service: chosen }),
  }
}
