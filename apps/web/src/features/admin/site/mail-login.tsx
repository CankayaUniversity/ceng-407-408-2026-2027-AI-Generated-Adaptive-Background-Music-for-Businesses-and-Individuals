import { useTranslations } from 'next-intl'

import { PasswordField } from '@/components/password-field'
import { TextField } from '@/components/text-field'
import type { Schema } from '@/lib/api/schema-type'

import type { MailFields } from './mail-fields'

type MailLoginProps = {
  saved: Schema<'SavedMailAccount'> | null
  isPasswordNeeded: boolean
  fields: MailFields
  onChange: (changes: Partial<MailFields>) => void
}

export function MailLogin({ saved, isPasswordNeeded, fields, onChange }: MailLoginProps) {
  const text = useTranslations('admin.mail')
  const end = saved?.last_four ?? null

  function writeHint() {
    if (end === null || isPasswordNeeded) {
      return text('passwordAgain')
    }

    return `${end === '' ? text('passwordSaved') : text('passwordEnds', { end })} ${text('passwordKeep')}`
  }

  return (
    <>
      <TextField
        label={text('sender')}
        type="email"
        required
        autoComplete="off"
        value={fields.sender}
        onChange={(sender) => onChange({ sender })}
      />

      <TextField
        label={text('username')}
        isOptional
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        value={fields.username}
        onChange={(username) => onChange({ username })}
      />

      {fields.username.trim() !== '' && (
        <PasswordField
          label={text('password')}
          hint={writeHint()}
          required={isPasswordNeeded}
          autoComplete="new-password"
          value={fields.password}
          onChange={(password) => onChange({ password })}
        />
      )}
    </>
  )
}
