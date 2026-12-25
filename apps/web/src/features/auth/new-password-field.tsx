import { useTranslations } from 'next-intl'

import { PasswordField } from '@/components/password-field'
import { longestPassword, shortestPassword } from '@/lib/limits'

import { isLongEnough } from './check-fields'

type NewPasswordFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  isChecked: boolean
}

export function NewPasswordField({ label, value, onChange, isChecked }: NewPasswordFieldProps) {
  const text = useTranslations()

  const problem =
    isChecked && !isLongEnough(value)
      ? text('auth.problems.short', { count: shortestPassword })
      : undefined

  return (
    <PasswordField
      label={label}
      hint={text('shared.passwordRule', { count: shortestPassword })}
      autoComplete="new-password"
      maxLength={longestPassword}
      value={value}
      problem={problem}
      onChange={onChange}
    />
  )
}
