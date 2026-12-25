import { useTranslations } from 'next-intl'

import { PasswordField } from '@/components/password-field'
import type { Schema } from '@/lib/api/schema-type'

type KeyFieldProps = {
  saved: Schema<'SavedProvider'> | undefined
  isNeeded: boolean
  value: string
  onChange: (value: string) => void
}

export function KeyField({ saved, isNeeded, value, onChange }: KeyFieldProps) {
  const text = useTranslations('admin.services')

  function writeHint(end: string) {
    const savedKey = end === '' ? text('keySaved') : text('keyEnds', { end })

    return `${savedKey} ${text(isNeeded ? 'keyAgain' : 'keyKeep')}`
  }

  return (
    <PasswordField
      label={text('key')}
      hint={saved && writeHint(saved.last_four)}
      required={isNeeded}
      autoComplete="new-password"
      value={value}
      onChange={onChange}
    />
  )
}
