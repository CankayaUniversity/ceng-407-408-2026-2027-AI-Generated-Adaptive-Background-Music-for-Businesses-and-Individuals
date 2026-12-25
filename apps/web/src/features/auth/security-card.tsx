'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { Dialog } from '@/components/dialog'

import { ChangePassword } from './change-password'
import { Devices } from './devices'
import styles from './security-card.module.css'

export function SecurityCard({ email }: { email: string }) {
  const text = useTranslations('settings.security')
  const [isChanging, setIsChanging] = useState(false)

  return (
    <Card title={text('title')}>
      <div className={styles.parts}>
        <div>
          <Button onClick={() => setIsChanging(true)}>{text('change')}</Button>
        </div>

        <Devices />

        <Dialog title={text('change')} isOpen={isChanging} onOpenChange={setIsChanging}>
          <ChangePassword email={email} onChanged={() => setIsChanging(false)} />
        </Dialog>
      </div>
    </Card>
  )
}
