import { useTranslations } from 'next-intl'

import { TextArea } from '@/components/text-area'
import { TextField } from '@/components/text-field'
import { WindowForm } from '@/components/windows/window-form'
import type { Schema } from '@/lib/api/schema-type'
import { longestExtraFields } from '@/lib/limits'
import { useDraft } from '@/lib/use-draft'

import { ServiceActions } from './service-actions'
import { readExtraFields, writeExtraFields } from './extra-fields'
import { KeyField } from './key-field'
import { useSaveService } from './use-save-service'

function readFields(saved: Schema<'SavedProvider'> | undefined) {
  const settings = saved?.settings.kind === 'music' ? undefined : saved?.settings

  return {
    address: settings?.address ?? '',
    model: settings?.model ?? '',
    extraFields: writeExtraFields(settings?.extra_fields ?? {}),
    key: '',
  }
}

type LanguageModelFormProps = {
  kind: 'photo' | 'text'
  saved: Schema<'SavedProvider'> | undefined
}

export function LanguageModelForm({ kind, saved }: LanguageModelFormProps) {
  const text = useTranslations('admin.services')
  const { fields, isChanged, change } = useDraft(saved, readFields)
  const service = useSaveService()
  const extraFields = readExtraFields(fields.extraFields)
  const needsKey = !saved || fields.address !== readFields(saved).address

  function save() {
    if (extraFields) {
      service.mutate({
        body: {
          kind,
          service: 'openai_format',
          address: fields.address.trim(),
          model: fields.model.trim(),
          extra_fields: extraFields,
          key: fields.key.trim() || null,
        },
      })
    }
  }

  return (
    <WindowForm onSend={save}>
      <TextField
        label={text('address')}
        type="url"
        required
        autoComplete="off"
        value={fields.address}
        onChange={(address) => change({ address })}
      />

      <KeyField
        saved={saved}
        isNeeded={needsKey}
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
        canSave={extraFields !== null && !service.isPending}
      />
    </WindowForm>
  )
}
