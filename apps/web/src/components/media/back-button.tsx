import { ChevronLeftIcon } from '@heroicons/react/24/outline'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

import { homeAddress, landingAddress } from '@/lib/addresses'
import { useMe } from '@/lib/session/session-provider'

import { IconButton } from '../icon-button'

import styles from './page-hero.module.css'

export function BackButton() {
  const text = useTranslations('shared')
  const router = useRouter()
  const me = useMe()

  function goBack() {
    const canGoBack =
      'navigation' in window &&
      window.navigation instanceof EventTarget &&
      'canGoBack' in window.navigation
        ? window.navigation.canGoBack
        : window.history.length > 1

    if (canGoBack) {
      router.back()
    } else {
      router.replace(me ? homeAddress : landingAddress)
    }
  }

  return (
    <IconButton
      className={styles.back}
      label={text('back')}
      Icon={ChevronLeftIcon}
      onClick={goBack}
    />
  )
}
