import { QuestionMarkCircleIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Dialog } from '@/components/dialog'
import { IconButton } from '@/components/icon-button'

import styles from './keys-help.module.css'
import { KeysList } from './keys-list'

export function KeysHelp() {
  const text = useTranslations('player')
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <span className={styles.trigger}>
        <IconButton
          label={text('keys.title')}
          look="player"
          Icon={QuestionMarkCircleIcon}
          onClick={() => setIsOpen(true)}
        />
      </span>

      <Dialog title={text('keys.title')} isOpen={isOpen} onOpenChange={setIsOpen}>
        <KeysList />
      </Dialog>
    </>
  )
}
