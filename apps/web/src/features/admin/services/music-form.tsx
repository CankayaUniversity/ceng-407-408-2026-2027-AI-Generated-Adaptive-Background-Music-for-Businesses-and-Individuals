import { useTranslations } from 'next-intl'

import { TextField } from '@/components/text-field'
import { WindowForm } from '@/components/windows/window-form'
import type { Schema } from '@/lib/api/schema-type'
import { mostSongsAtOnce } from '@/lib/limits'
import { useDraft } from '@/lib/use-draft'

import { ServiceActions } from './service-actions'
import { KeyField } from './key-field'
import { useSaveService } from './use-save-service'

function readFields(saved: Schema<'SavedProvider'> | undefined) {
  const settings = saved?.settings.service === 'elevenlabs' ? saved.settings : undefined

  return {
    model: settings?.model ?? '',
    songsAtOnce: settings ? String(settings.songs_at_once) : '',
    key: '',
  }
}

export function MusicForm({ saved }: { saved: Schema<'SavedProvider'> | undefined }) {
  const text = useTranslations('admin.services')
  const { fields, isChanged, change } = useDraft(saved, readFields)
  const service = useSaveService()

  const save = () =>
    service.mutate({
      body: {
        kind: 'music',
        service: 'elevenlabs',
        model: fields.model.trim(),
        songs_at_once: Number(fields.songsAtOnce),
        key: fields.key.trim() || null,
      },
    })

  return (
    <WindowForm onSend={save}>
      <KeyField
        saved={saved}
        isNeeded={!saved}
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

      <TextField
        label={text('songsAtOnce')}
        hint={text('songsAtOnceHint', { most: mostSongsAtOnce })}
        type="number"
        inputMode="numeric"
        required
        min={1}
        max={mostSongsAtOnce}
        value={fields.songsAtOnce}
        onChange={(songsAtOnce) => change({ songsAtOnce })}
      />

      <ServiceActions
        key={saved?.changed_at}
        kind="music"
        isSaved={saved !== undefined}
        isChanged={isChanged}
        canSave={!service.isPending}
      />
    </WindowForm>
  )
}
