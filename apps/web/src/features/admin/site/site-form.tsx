import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { Switch } from '@/components/switch'
import { TextField } from '@/components/text-field'
import { useMessages } from '@/components/use-messages'
import { WindowForm } from '@/components/windows/window-form'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { longestOperator, mostSongsEachDay } from '@/lib/limits'
import { useDraft } from '@/lib/use-draft'

import { FormActions } from '../parts/form-actions'

const readFields = (saved: Schema<'SiteChoices'>) => ({
  isOpen: saved.sign_up_is_open,
  webAddress: saved.web_address,
  songsEachDay: String(saved.songs_each_day),
  operator: saved.operator,
  contact: saved.contact_email ?? '',
})

export function SiteForm({ saved }: { saved: Schema<'SiteChoices'> }) {
  const text = useTranslations('admin.site')
  const shared = useTranslations('shared')
  const { fields, isChanged, change } = useDraft(saved, readFields)
  const { showMessage, showProblem } = useMessages()

  const site = api.useMutation('put', '/api/admin/site', {
    onSuccess: () => showMessage(text('saved')),
    onError: showProblem,
  })

  const save = () =>
    site.mutate({
      body: {
        sign_up_is_open: fields.isOpen,
        web_address: fields.webAddress.trim(),
        songs_each_day: Number(fields.songsEachDay),
        operator: fields.operator.trim(),
        contact_email: fields.contact.trim() || null,
      },
    })

  return (
    <WindowForm onSend={save}>
      <Switch
        label={text('signUp')}
        description={text('signUpDescription')}
        isOn={fields.isOpen}
        onChange={(isOpen) => change({ isOpen })}
      />

      <TextField
        label={text('webAddress')}
        hint={text('webAddressHint')}
        type="url"
        required
        autoComplete="off"
        value={fields.webAddress}
        onChange={(webAddress) => change({ webAddress })}
      />

      <TextField
        label={text('songsEachDay')}
        hint={text('songsEachDayHint', { most: mostSongsEachDay })}
        type="number"
        inputMode="numeric"
        required
        min={0}
        max={mostSongsEachDay}
        value={fields.songsEachDay}
        onChange={(songsEachDay) => change({ songsEachDay })}
      />

      <TextField
        label={text('operator')}
        hint={text('operatorHint')}
        maxLength={longestOperator}
        autoComplete="off"
        value={fields.operator}
        onChange={(operator) => change({ operator })}
      />

      <TextField
        label={text('contact')}
        hint={text('contactHint')}
        type="email"
        autoComplete="off"
        value={fields.contact}
        onChange={(contact) => change({ contact })}
      />

      <FormActions>
        <Button type="submit" look="primary" disabled={!isChanged || site.isPending}>
          {shared('save')}
        </Button>
      </FormActions>
    </WindowForm>
  )
}
