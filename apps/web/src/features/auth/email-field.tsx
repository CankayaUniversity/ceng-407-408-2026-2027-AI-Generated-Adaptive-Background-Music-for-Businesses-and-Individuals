import { useTranslations } from 'next-intl'

import { TextField } from '@/components/text-field'
import { longestEmail } from '@/lib/limits'

import { isEmail } from './check-fields'

type EmailFieldProps = {
  value: string
  onChange: (value: string) => void
  isChecked: boolean
}

export function EmailField({ value, onChange, isChecked }: EmailFieldProps) {
  const text = useTranslations()

  return (
    <TextField
      label={text('shared.email')}
      type="email"
      autoComplete="username"
      autoCapitalize="none"
      spellCheck={false}
      maxLength={longestEmail}
      value={value}
      problem={isChecked && !isEmail(value) ? text('auth.problems.email') : undefined}
      onChange={onChange}
    />
  )
}
