import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { Dialog } from '@/components/dialog'
import { DialogActions } from '@/components/dialog-actions'
import { PasswordField } from '@/components/password-field'
import { WindowForm } from '@/components/windows/window-form'
import { longestPassword } from '@/lib/limits'
import { api } from '@/lib/api/browser'
import { useProblemText } from '@/lib/api/use-problem-text'
import { leaveApp } from '@/lib/session/log-out'

import styles from './delete-account.module.css'

const things = ['profile', 'songs', 'playlists', 'history'] as const

function DeleteAccountForm({ email }: { email: string }) {
  const text = useTranslations('settings.leave')
  const shared = useTranslations('shared')
  const describe = useProblemText()
  const [password, setPassword] = useState('')
  const remove = api.useMutation('post', '/api/users/me/deletion', { onSuccess: leaveApp })

  return (
    <WindowForm onSend={() => remove.mutate({ body: { password } })}>
      <ul className={styles.things}>
        {things.map((thing) => (
          <li key={thing}>{text(`things.${thing}`)}</li>
        ))}
      </ul>

      <input type="text" autoComplete="username" value={email} readOnly hidden />

      <PasswordField
        label={text('confirm')}
        autoComplete="current-password"
        maxLength={longestPassword}
        value={password}
        problem={remove.isError ? describe(remove.error) : undefined}
        onChange={(typed) => {
          setPassword(typed)
          remove.reset()
        }}
      />

      <DialogActions>
        <Button
          type="submit"
          look="danger"
          disabled={password === '' || remove.isPending || remove.isSuccess}
        >
          {shared('deleteAccount')}
        </Button>
      </DialogActions>
    </WindowForm>
  )
}

type DeleteAccountProps = {
  email: string
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
}

export function DeleteAccount({ email, isOpen, onOpenChange }: DeleteAccountProps) {
  const text = useTranslations('settings.leave')

  return (
    <Dialog
      title={text('deleteTitle')}
      description={text('deleteDescription')}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <DeleteAccountForm email={email} />
    </Dialog>
  )
}
