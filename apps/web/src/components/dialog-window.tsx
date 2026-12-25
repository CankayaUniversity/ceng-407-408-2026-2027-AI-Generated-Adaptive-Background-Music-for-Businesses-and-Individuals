import { Dialog } from '@base-ui/react/dialog'
import { useRef, type ReactNode } from 'react'

import { useIsPhone } from '@/lib/use-is-phone'

import styles from './dialog-window.module.css'

type DialogWindowProps = {
  title: string
  description?: string
  close?: ReactNode
  children: ReactNode
}

export function DialogWindow({ title, description, close, children }: DialogWindowProps) {
  const popup = useRef<HTMLDivElement>(null)
  const isPhone = useIsPhone()

  return (
    <Dialog.Portal>
      <Dialog.Backdrop className={styles.backdrop} forceRender />

      <Dialog.Viewport className={styles.viewport}>
        <Dialog.Popup ref={popup} className={styles.window} initialFocus={isPhone ? popup : true}>
          <header className={styles.header}>
            <Dialog.Title className={styles.title}>{title}</Dialog.Title>

            {description && (
              <Dialog.Description className={styles.description}>{description}</Dialog.Description>
            )}
          </header>

          <div className={styles.body}>{children}</div>

          {close && <div className={styles.close}>{close}</div>}
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>
  )
}
