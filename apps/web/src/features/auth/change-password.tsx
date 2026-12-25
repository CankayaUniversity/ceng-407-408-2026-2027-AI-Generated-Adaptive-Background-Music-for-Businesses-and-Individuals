import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { DialogActions } from '@/components/dialog-actions'
import { PasswordField } from '@/components/password-field'
import { useMessages } from '@/components/use-messages'
import { longestPassword } from '@/lib/limits'
import { api } from '@/lib/api/browser'
import { hasCode } from '@/lib/api/problem'
import { useProblemText } from '@/lib/api/use-problem-text'

import { AuthForm } from './auth-form'
import { isLongEnough } from './check-fields'
import { FormProblem } from './form-problem'
import { NewPasswordField } from './new-password-field'

type ChangePasswordProps = {
  email: string
  onChanged: () => void
}

export function ChangePassword({ email, onChanged }: ChangePasswordProps) {
  const text = useTranslations()
  const { showMessage } = useMessages()
  const describe = useProblemText()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [isChecked, setIsChecked] = useState(false)

  const change = api.useMutation('put', '/api/auth/password', {
    onSuccess: () => {
      showMessage(text('settings.security.changed'))
      onChanged()
    },
  })

  const isWrongPassword = hasCode(change.error, 'wrong_password')

  function findProblemOfCurrent() {
    if (isChecked && currentPassword === '') {
      return text('auth.problems.password')
    }

    return isWrongPassword ? describe(change.error) : undefined
  }

  function send() {
    change.mutate({ body: { current_password: currentPassword, new_password: newPassword } })
  }

  return (
    <AuthForm
      isReady={currentPassword !== '' && isLongEnough(newPassword)}
      onRefuse={() => setIsChecked(true)}
      onSend={send}
    >
      <input type="text" autoComplete="username" value={email} readOnly hidden />

      <PasswordField
        label={text('settings.security.current')}
        autoComplete="current-password"
        maxLength={longestPassword}
        value={currentPassword}
        problem={findProblemOfCurrent()}
        onChange={setCurrentPassword}
      />

      <NewPasswordField
        label={text('shared.newPassword')}
        value={newPassword}
        isChecked={isChecked}
        onChange={setNewPassword}
      />

      {change.isError && !isWrongPassword && <FormProblem problem={change.error} />}

      <DialogActions>
        <Button type="submit" look="primary" disabled={change.isPending}>
          {text('auth.reset.save')}
        </Button>
      </DialogActions>
    </AuthForm>
  )
}
