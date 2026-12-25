import { PlayIcon } from '@heroicons/react/24/solid'
import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { signUpAddress } from '@/lib/addresses'

import styles from './closing.module.css'

export function Closing() {
  const text = useTranslations('landing')

  return (
    <section className={styles.closing}>
      <h2>{text('closing.title')}</h2>

      <ButtonLink href={signUpAddress} look="primary">
        <PlayIcon />

        {text('start')}
      </ButtonLink>
    </section>
  )
}
