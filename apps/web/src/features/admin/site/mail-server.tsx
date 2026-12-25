import { useTranslations } from 'next-intl'

import { Select } from '@/components/select'
import { TextField } from '@/components/text-field'
import { largestPort } from '@/lib/limits'

import type { MailFields } from './mail-fields'

const securities = ['starttls', 'tls', 'none'] as const

type MailServerProps = {
  fields: MailFields
  onChange: (changes: Partial<MailFields>) => void
}

export function MailServer({ fields, onChange }: MailServerProps) {
  const text = useTranslations('admin.mail')

  return (
    <>
      <TextField
        label={text('server')}
        required
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        value={fields.server}
        onChange={(server) => onChange({ server })}
      />

      <TextField
        label={text('port')}
        type="number"
        inputMode="numeric"
        required
        min={1}
        max={largestPort}
        value={fields.port}
        onChange={(port) => onChange({ port })}
      />

      <Select
        label={text('security')}
        choices={securities.map((value) => ({ value, label: text(`securities.${value}`) }))}
        value={fields.security}
        onChange={(security) => onChange({ security })}
      />
    </>
  )
}
