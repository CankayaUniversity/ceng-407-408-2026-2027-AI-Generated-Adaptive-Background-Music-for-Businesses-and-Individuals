'use client'

import { useMutation } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { useMessages } from '@/components/use-messages'
import { logOut } from '@/lib/session/log-out'

import { DeleteAccount } from './delete-account'
import styles from './settings.module.css'

export function LeaveCard({ email }: { email: string }) {
  const text = useTranslations()
  const { showProblem } = useMessages()
  const [isDeleting, setIsDeleting] = useState(false)
  const leave = useMutation({ mutationFn: logOut, onError: showProblem })

  return (
    <Card title={text('settings.leave.title')}>
      <div className={styles.actions}>
        <Button disabled={leave.isPending} onClick={() => leave.mutate()}>
          {text('navigation.logOut')}
        </Button>

        <Button look="danger" onClick={() => setIsDeleting(true)}>
          {text('shared.deleteAccount')}
        </Button>
      </div>

      <DeleteAccount email={email} isOpen={isDeleting} onOpenChange={setIsDeleting} />
    </Card>
  )
}
