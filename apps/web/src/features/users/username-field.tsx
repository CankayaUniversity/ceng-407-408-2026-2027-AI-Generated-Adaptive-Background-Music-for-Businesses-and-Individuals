import { useTranslations } from 'next-intl'

import { TextField } from '@/components/text-field'
import { longestUsername, shortestUsername } from '@/lib/limits'
import { useProblemText } from '@/lib/api/use-problem-text'

import type { UsernameCheck } from './use-username'
import styles from './username-field.module.css'

type UsernameFieldProps = {
  hideLabel?: boolean
  value: string
  onChange: (value: string) => void
  check: UsernameCheck
}

export function UsernameField({ hideLabel = false, value, onChange, check }: UsernameFieldProps) {
  const text = useTranslations('users.username')
  const describe = useProblemText()

  function findProblem() {
    switch (check.state) {
      case 'wrong':
      case 'taken':
        return text(check.state)

      case 'unknown':
        return describe(check.problem)

      case 'checking':
      case 'free':
      case 'own':
        return undefined
    }
  }

  return (
    <TextField
      hideLabel={hideLabel}
      label={text('label')}
      hint={text('hint', { shortest: shortestUsername, longest: longestUsername })}
      autoComplete="off"
      autoCapitalize="none"
      spellCheck={false}
      maxLength={longestUsername}
      value={value}
      problem={findProblem()}
      onChange={(name) => onChange(name.toLowerCase())}
      end={
        <span className={styles.state} role="status" data-state={check.state}>
          {(check.state === 'checking' || check.state === 'free') && text(check.state)}
        </span>
      }
    />
  )
}
