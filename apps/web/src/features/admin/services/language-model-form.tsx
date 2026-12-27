import { useTranslations } from 'next-intl'

import { ChoiceGroup } from '@/components/choice-group'
import { TextArea } from '@/components/text-area'
import { TextField } from '@/components/text-field'
import { WindowForm } from '@/components/windows/window-form'
import type { Schema } from '@/lib/api/schema-type'
import { longestExtraFields } from '@/lib/limits'

import { ServiceActions } from './service-actions'
import { readExtraFields } from './extra-fields'
import { KeyField } from './key-field'
import { needsNewKey, writeSettings, type LanguageModelKind } from './language-model-fields'
import { useLanguageModelDraft } from './use-language-model-draft'
import { useSaveService } from './use-save-service'

type LanguageModelFormProps = {
  kind: LanguageModelKind
  saved: Schema<'SavedProvider'> | undefined
}

export function LanguageModelForm({ kind, saved }: LanguageModelFormProps) {
  const text = useTranslations('admin.services')
  const { service, fields, isChanged, change, chooseService } = useLanguageModelDraft(saved)
  const saving = useSaveService()
  const extraFields = readExtraFields(fields.extraFields)

  function save() {
    if (extraFields) {
      saving.mutate({ body: writeSettings(kind, service, fields, extraFields) })
    }
  }

  return (
    <WindowForm onSend={save}>
      <ChoiceGroup
        label={text('service')}
        look="segments"
        choices={[
          { value: 'openai_format', label: text('openAiFormat') },
          { value: 'anthropic', label: text('claude') },
        ]}
        value={service}
        onChange={chooseService}
      />

      {service === 'openai_format' && (
        <TextField
          label={text('address')}
          type="url"
          required
          autoComplete="off"
          value={fields.address}
          onChange={(address) => change({ address })}
        />
      )}

      <KeyField
        saved={saved}
        isNeeded={needsNewKey(saved, service, fields.address)}
        value={fields.key}
        onChange={(key) => change({ key })}
      />

      <TextField
        label={text('model')}
        required
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        value={fields.model}
        onChange={(model) => change({ model })}
      />

      <TextArea
        label={text('extraFields')}
        isOptional
        hint={text('extraFieldsHint')}
        problem={extraFields ? undefined : text('extraFieldsProblem')}
        longest={longestExtraFields}
        value={fields.extraFields}
        onChange={(entry) => change({ extraFields: entry })}
      />

      <ServiceActions
        key={saved?.changed_at}
        kind={kind}
        isSaved={saved !== undefined}
        isChanged={isChanged}
        canSave={extraFields !== null && !saving.isPending}
      />
    </WindowForm>
  )
}
