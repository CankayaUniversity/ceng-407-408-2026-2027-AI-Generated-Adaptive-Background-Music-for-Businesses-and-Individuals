'use client'

import { Dialog } from '@base-ui/react/dialog'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'

import { MovingSearch } from '@/components/moving-icon/action-icons'
import { useMe } from '@/lib/session/session-provider'

import styles from './search-box.module.css'
import { SearchView } from './search-view'

export function SearchBox() {
  const text = useTranslations()
  const me = useMe()
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!me || open) {
      return
    }

    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey) {
        return
      }

      const command = event.metaKey || event.ctrlKey
      const target = event.target

      const matches = command
        ? !event.shiftKey && event.key.toLowerCase() === 'k'
        : event.key === '/'

      if (!matches || !(target instanceof Element) || target.closest('[role="dialog"], dialog')) {
        return
      }

      if (!command && target.closest('input, textarea, select, [contenteditable]')) {
        return
      }

      event.preventDefault()
      trigger.current?.click()
    }

    document.addEventListener('keydown', shortcut)

    return () => document.removeEventListener('keydown', shortcut)
  }, [me, open])

  if (!me) {
    return null
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        ref={trigger}
        className={styles.button}
        aria-label={`${text('pages.search')}, ${text('search.field')} /`}
        aria-keyshortcuts="Control+k Meta+k /"
      >
        <MovingSearch />

        <span>{text('search.field')}</span>

        <kbd aria-hidden="true">/</kbd>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Backdrop className={styles.backdrop} />

        <SearchView onClose={() => setOpen(false)} />
      </Dialog.Portal>
    </Dialog.Root>
  )
}
