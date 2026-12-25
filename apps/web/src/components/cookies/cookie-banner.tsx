import { ShieldCheckIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { IconButton } from '../icon-button'

import { CookieActions } from './cookie-actions'
import styles from './cookie-banner.module.css'
import { CookieLink } from './cookie-link'

type CookieBannerProps = {
  isOpen: boolean
  onCustomize: () => void
}

function overlaps(banner: HTMLElement, focused: Element) {
  const card = banner.getBoundingClientRect()
  const item = focused.getBoundingClientRect()

  return (
    item.left < card.right &&
    item.right > card.left &&
    item.top < card.bottom &&
    item.bottom > card.top
  )
}

function keepFocusVisible(banner: HTMLElement | null) {
  if (!banner) {
    return
  }

  const show = () => banner.removeAttribute('data-covered')

  const checkFocus = () => {
    const target = document.activeElement

    if (target?.matches(':focus-visible') && !banner.contains(target) && overlaps(banner, target)) {
      banner.setAttribute('data-covered', '')
      document.addEventListener('pointermove', show, { once: true })
    } else {
      show()
    }
  }

  document.addEventListener('focusin', checkFocus)

  return () => {
    document.removeEventListener('focusin', checkFocus)
    document.removeEventListener('pointermove', show)
  }
}

export function CookieBanner({ isOpen, onCustomize }: CookieBannerProps) {
  const text = useTranslations('cookies')
  const [isDismissed, dismiss] = useState(false)

  if (isDismissed) {
    return null
  }

  return (
    <section
      ref={keepFocusVisible}
      data-away={isOpen || undefined}
      className={styles.banner}
      aria-label={text('title')}
    >
      <div className={styles.heading}>
        <h2 className={styles.title}>
          <ShieldCheckIcon aria-hidden="true" />

          {text('title')}
        </h2>

        <IconButton Icon={XMarkIcon} label={text('dismiss')} onClick={() => dismiss(true)} />
      </div>

      <p className={styles.summary}>
        {text('summary') + ' '}

        <CookieLink />
      </p>

      <CookieActions onCustomize={onCustomize} />
    </section>
  )
}
